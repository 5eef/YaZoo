<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShowcaseRegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_showcase_blocks_web_mobile_and_registration_otp_before_database_or_sms_work(): void
    {
        config(['operations.deployment_profile' => 'showcase']);
        $before = User::query()->count();

        $payload = [
            'name' => 'Isolated Demo Registration',
            'email' => 'isolated-registration@example.test',
            'password' => 'Isolated-Password-2026!',
            'password_confirmation' => 'Isolated-Password-2026!',
            'phone' => '+212600000000',
        ];

        $this->postJson('/api/auth/register', $payload)
            ->assertStatus(503)
            ->assertJsonPath('error', 'showcase.registration_disabled');
        $this->postJson('/api/auth/mobile/register', $payload)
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
