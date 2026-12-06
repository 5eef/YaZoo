<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ShowcaseRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_showcase_registration_can_be_enabled_for_web_and_mobile_and_records_legal_consent(): void
    {
        config([
            'operations.deployment_profile' => 'showcase',
            'operations.showcase_public_registration_enabled' => true,
            'auth.admin_bootstrap.enabled' => false,
        ]);
        Mail::fake();
        $before = User::query()->count();

        $payload = [
            'name' => 'Isolated Demo Registration',
            'email' => 'isolated-registration@example.test',
            'password' => 'Isolated-Password-2026!',
            'password_confirmation' => 'Isolated-Password-2026!',
            'phone' => '+212600000000',
            'terms_accepted' => true,
            'privacy_accepted' => true,
            'preferred_locale' => 'fr',
        ];

        $this->postJson('/api/auth/register', $payload)
            ->assertCreated()
            ->assertCookie('yazoo_api_token')
            ->assertJsonPath('user.isAdmin', false);
        $this->assertDatabaseHas('users', ['email' => $payload['email'], 'is_admin' => false]);
        $this->assertDatabaseHas('privacy_consents', ['type' => 'cgu', 'accepted' => true]);
        $this->assertDatabaseHas('privacy_consents', ['type' => 'privacy', 'accepted' => true]);

        $mobile = $payload;
        $mobile['email'] = 'isolated-mobile-registration@example.test';
        $mobile['phone'] = '+212600000001';
        $mobile['device_name'] = 'Isolated Android';
        $this->postJson('/api/auth/mobile/register', $mobile)
            ->assertCreated()
            ->assertCookieMissing('yazoo_api_token')
            ->assertJsonPath('user.isAdmin', false)
            ->assertJsonStructure(['token', 'expires_at']);
        $this->assertDatabaseHas('users', ['email' => $mobile['email'], 'is_admin' => false]);
        $this->assertSame($before + 2, User::query()->count());
    }

    public function test_showcase_registration_requires_both_legal_consents(): void
    {
        config([
            'operations.deployment_profile' => 'showcase',
            'operations.showcase_public_registration_enabled' => true,
        ]);

        $this->postJson('/api/auth/register', [
            'name' => 'Consent Missing',
            'email' => 'consent-missing@example.test',
            'password' => 'Isolated-Password-2026!',
            'password_confirmation' => 'Isolated-Password-2026!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['terms_accepted', 'privacy_accepted']);

        $this->assertDatabaseMissing('users', ['email' => 'consent-missing@example.test']);
    }

    public function test_showcase_registration_is_rejected_when_explicitly_disabled(): void
    {
        config([
            'operations.deployment_profile' => 'showcase',
            'operations.showcase_public_registration_enabled' => false,
        ]);
        $before = User::query()->count();

        $payload = [
            'name' => 'Isolated Demo Registration',
            'email' => 'isolated-registration@example.test',
            'password' => 'Isolated-Password-2026!',
            'password_confirmation' => 'Isolated-Password-2026!',
            'terms_accepted' => true,
            'privacy_accepted' => true,
        ];

        $this->postJson('/api/auth/register', $payload)
            ->assertStatus(503)
            ->assertJsonPath('error', 'showcase.registration_disabled');
        $this->postJson('/api/auth/mobile/register', $payload + ['device_name' => 'Android'])
            ->assertStatus(503)
            ->assertJsonPath('error', 'showcase.registration_disabled');
        $this->postJson('/api/auth/otp/request', [
            'phone' => '+212600000000',
            'intent' => 'register',
        ])->assertStatus(503)
            ->assertJsonPath('error', 'showcase.registration_disabled');

        $this->assertSame($before, User::query()->count());
        $this->assertDatabaseMissing('users', ['email' => 'isolated-registration@example.test']);
    }
}
