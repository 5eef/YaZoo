FROM nginx@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3

RUN apk upgrade --no-cache 'libcrypto3>=3.5.9-r2' 'libssl3>=3.5.9-r2' \
    && apk add --no-cache 'libxml2>=2.13.9-r5' 'libxslt>=1.1.43-r4' 'musl-utils>=1.2.6-r3' 'musl>=1.2.6-r3' \
    && sed -i -e '/^user[[:space:]]/d' -e 's@^pid[[:space:]].*;@pid /tmp/nginx.pid;@' /etc/nginx/nginx.conf \
    && chown -R nginx:nginx /var/cache/nginx

COPY api.conf /etc/nginx/conf.d/default.conf
USER nginx
EXPOSE 8080
