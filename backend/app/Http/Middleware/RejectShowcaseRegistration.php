<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RejectShowcaseRegistration
{
    public function handle(Request $request, Closure $next): Response
    {
        $isRegistration = $request->is('api/auth/register')
            || $request->is('api/auth/mobile/register')
            || ($request->is('api/auth/otp/request') && $request->input('intent') === 'register');

        if (
            $isRegistration
            && config('operations.deployment_profile') === 'showcase'
            && ! config('operations.showcase_public_registration_enabled')
        ) {
            return new JsonResponse([
                'error' => 'showcase.registration_disabled',
                'message' => __('messages.auth.register_temporarily_unavailable'),
            ], 503);
        }

        return $next($request);
    }
}
