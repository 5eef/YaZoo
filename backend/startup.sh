#!/bin/sh
set -e

if [ "${YAZOO_RUN_SHOWCASE_BOOTSTRAP:-false}" = "true" ]; then
    if [ "${YAZOO_RUN_MIGRATIONS:-false}" != "true" ]; then
        echo "YAZOO_RUN_MIGRATIONS=true is required for showcase bootstrap." >&2
        exit 1
    fi

    if [ -z "${YAZOO_SHOWCASE_CONFIRMATION:-}" ]; then
        echo "YAZOO_SHOWCASE_CONFIRMATION is required for showcase bootstrap." >&2
        exit 1
    fi

    php artisan yazoo:migrate-production

    if [ "${YAZOO_RESET_RUNTIME_STATE:-false}" = "true" ]; then
        php artisan queue:clear "${QUEUE_CONNECTION:-redis}" --force
    fi

    php artisan yazoo:bootstrap-showcase \
        --images="${YAZOO_SHOWCASE_IMAGES_PATH:-/opt/yazoo-showcase-images}" \
        --confirmation="${YAZOO_SHOWCASE_CONFIRMATION}"

    # Preserve the legacy completion marker in operation_markers before cache purge.
    if [ "${YAZOO_RESET_RUNTIME_STATE:-false}" = "true" ]; then
        php artisan cache:clear
    fi

    php artisan yazoo:ensure-showcase-media \
        --images="${YAZOO_SHOWCASE_IMAGES_PATH:-/opt/yazoo-showcase-images}"

    php artisan yazoo:refresh-showcase-availability \
        --confirmation="${YAZOO_SHOWCASE_CONFIRMATION}"

    sh /var/www/html/scripts/run-production-preflight.sh
else
    if [ "${YAZOO_RUN_DATABASE2_TEST_DATA_BOOTSTRAP:-false}" = "true" ] && [ "${YAZOO_RUN_MIGRATIONS:-false}" != "true" ]; then
        echo "YAZOO_RUN_MIGRATIONS=true is required for DATABASE #2 test-data bootstrap." >&2
        exit 1
    fi

    if [ "${YAZOO_RUN_RELEASE_ADMIN_BOOTSTRAP:-false}" = "true" ] && [ "${YAZOO_RUN_MIGRATIONS:-false}" != "true" ]; then
        echo "YAZOO_RUN_MIGRATIONS=true is required for release administrator bootstrap." >&2
        exit 1
    fi

    if [ "${YAZOO_RUN_MIGRATIONS:-false}" = "true" ]; then
        sh /var/www/html/scripts/run-production-preflight.sh --configuration-only
        php artisan yazoo:migrate-production
    fi

    if [ "${YAZOO_RUN_DATABASE2_TEST_DATA_BOOTSTRAP:-false}" = "true" ]; then
        if [ -z "${YAZOO_DATABASE2_TEST_DATA_BOOTSTRAP_CONFIRMATION:-}" ]; then
            echo "YAZOO_DATABASE2_TEST_DATA_BOOTSTRAP_CONFIRMATION is required." >&2
            exit 1
        fi

        php artisan yazoo:bootstrap-database2-test-data \
            --confirmation="${YAZOO_DATABASE2_TEST_DATA_BOOTSTRAP_CONFIRMATION}"
    fi

    if [ "${YAZOO_RUN_RELEASE_ADMIN_BOOTSTRAP:-false}" = "true" ]; then
        if [ -z "${YAZOO_RELEASE_ADMIN_BOOTSTRAP_CONFIRMATION:-}" ]; then
            echo "YAZOO_RELEASE_ADMIN_BOOTSTRAP_CONFIRMATION is required for release administrator bootstrap." >&2
            exit 1
        fi

        php artisan yazoo:bootstrap-release-admin \
            --confirmation="${YAZOO_RELEASE_ADMIN_BOOTSTRAP_CONFIRMATION}"
    fi

    if [ "${YAZOO_DEPLOYMENT_PROFILE:-}" = "showcase" ]; then
        php artisan yazoo:ensure-showcase-media --missing-only \
            --images="${YAZOO_SHOWCASE_IMAGES_PATH:-/opt/yazoo-showcase-images}"
    fi

    sh /var/www/html/scripts/run-production-preflight.sh

    if [ "${YAZOO_RESET_RUNTIME_STATE:-false}" = "true" ]; then
        php artisan cache:clear
        php artisan queue:clear "${QUEUE_CONNECTION:-redis}" --force
    fi
fi

if [ "${YAZOO_RUNTIME_OPTIMIZE:-true}" = "true" ]; then
    php artisan optimize
fi

managed_pids=""
scheduler_pid=""
queue_pid=""
php_fpm_pid=""
nginx_pid=""
reverb_pid=""

start_managed_process() {
    process_name="$1"
    shift
    "$@" &
    process_pid=$!
    managed_pids="${managed_pids} ${process_pid}"
    eval "${process_name}_pid=${process_pid}"
    echo "Started ${process_name} with PID ${process_pid}."
}

shutdown_managed_processes() {
    exit_status="${1:-0}"
    trap - TERM INT

    for process_pid in ${managed_pids}; do
        kill -TERM "${process_pid}" 2>/dev/null || true
    done

    for process_pid in ${managed_pids}; do
        wait "${process_pid}" 2>/dev/null || true
    done

    exit "${exit_status}"
}

check_managed_process() {
    process_name="$1"
    process_pid="$2"

    if [ -z "${process_pid}" ] || kill -0 "${process_pid}" 2>/dev/null; then
        return
    fi

    set +e
    wait "${process_pid}"
    process_status=$?
    set -e

    if [ "${process_status}" -eq 0 ]; then
        process_status=1
    fi

    echo "Managed process ${process_name} exited unexpectedly with status ${process_status}." >&2
    shutdown_managed_processes "${process_status}"
}

trap 'shutdown_managed_processes 143' TERM INT

if [ "${YAZOO_RUN_REVERB:-false}" = "true" ]; then
    if [ "${BROADCAST_CONNECTION:-}" != "reverb" ]; then
        echo "YAZOO_RUN_REVERB requires BROADCAST_CONNECTION=reverb." >&2
        shutdown_managed_processes 1
    fi
    start_managed_process reverb php artisan reverb:start --host=127.0.0.1 --port=8081
    reverb_attempt=1
    until php -r '$s = @fsockopen("127.0.0.1", 8081, $e, $m, 0.2); if (!$s) { exit(1); } fclose($s);'; do
        check_managed_process reverb "${reverb_pid}"
        if [ "${reverb_attempt}" -ge 30 ]; then
            echo "Reverb readiness timed out." >&2
            shutdown_managed_processes 1
        fi
        sleep 0.3
        reverb_attempt=$((reverb_attempt + 1))
    done
fi

if [ "${YAZOO_RUN_SCHEDULER:-false}" = "true" ]; then
    start_managed_process scheduler php artisan schedule:work
fi

if [ "${YAZOO_RUN_QUEUE_WORKER:-false}" = "true" ]; then
    start_managed_process queue php artisan queue:work "${QUEUE_CONNECTION:-redis}" --sleep="${YAZOO_QUEUE_SLEEP:-1}" --tries="${YAZOO_QUEUE_TRIES:-3}" --backoff="${YAZOO_QUEUE_BACKOFF:-5}" --timeout="${YAZOO_QUEUE_TIMEOUT:-90}" --memory="${YAZOO_QUEUE_MEMORY:-256}"
fi

start_managed_process php_fpm php-fpm -F

echo "Waiting for PHP-FPM on 127.0.0.1:9000 (30 attempts, up to approximately 15 seconds)."
fpm_attempt=1
while [ "${fpm_attempt}" -le 30 ]; do
    check_managed_process php-fpm "${php_fpm_pid}"
    if php -r '$socket = @fsockopen("127.0.0.1", 9000, $errno, $errstr, 0.2); if ($socket === false) { exit(1); } fclose($socket);'; then
        check_managed_process php-fpm "${php_fpm_pid}"
        echo "PHP-FPM is ready on 127.0.0.1:9000 (attempt ${fpm_attempt}/30)."
        break
    fi
    check_managed_process php-fpm "${php_fpm_pid}"
    if [ "${fpm_attempt}" -eq 30 ]; then
        echo "PHP-FPM readiness timed out on 127.0.0.1:9000 after 30 attempts; Nginx was not started." >&2
        shutdown_managed_processes 1
    fi
    sleep 0.3
    fpm_attempt=$((fpm_attempt + 1))
done

start_managed_process nginx nginx -g "daemon off;"

while true; do
    # Fail the container as one unit; the hosting supervisor restarts it.
    check_managed_process reverb "${reverb_pid}"
    check_managed_process scheduler "${scheduler_pid}"
    check_managed_process queue "${queue_pid}"
    check_managed_process php-fpm "${php_fpm_pid}"
    check_managed_process nginx "${nginx_pid}"
    sleep 2
done
