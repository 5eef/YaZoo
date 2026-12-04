<?php

namespace Tests\Feature\Feed;

use App\Models\Comment;
use App\Models\Community;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

class FeedApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_feed_or_stories(): void
    {
        $this->getJson('/api/posts')->assertUnauthorized();
        $this->getJson('/api/stories')->assertUnauthorized();
    }

    protected function fakeImageUpload(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            $name,
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2FoAAAAASUVORK5CYII='),
        );
    }

    public function test_authenticated_user_can_list_feed_posts(): void
    {
        $viewer = User::factory()->create();
        $post = Post::factory()->create([
            'content' => 'Premier post YaZoo',
            'tags' => ['chiens', 'astuces'],
        ]);
        Comment::factory()->create([
            'post_id' => $post->id,
        ]);
        $post->likes()->create([
            'user_id' => $viewer->id,
        ]);

        Sanctum::actingAs($viewer, ['*']);

        $response = $this->getJson('/api/posts');

        $response
            ->assertOk()
            ->assertJsonPath('data.0.content', 'Premier post YaZoo')
            ->assertJsonPath('data.0.likes', 1)
            ->assertJsonPath('data.0.liked', true)
            ->assertJsonPath('data.0.userReaction', 'like')
            ->assertJsonPath('data.0.reactions.0.reaction', 'like')
            ->assertJsonPath('data.0.commentsCount', 1)
            ->assertJsonPath('data.0.tags.0', 'chiens');
    }

    public function test_authenticated_user_can_create_read_update_and_delete_own_post(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $response = $this->postJson('/api/posts', [
            'content' => 'Mon premier post backend.',
            'location' => 'Casablanca',
            'tags' => ['animaux', 'communaute'],
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.content', 'Mon premier post backend.')
            ->assertJsonPath('data.location', 'Casablanca')
            ->assertJsonPath('data.tags.0', 'animaux');

        $this->assertDatabaseHas('posts', [
            'content' => 'Mon premier post backend.',
            'location' => 'Casablanca',
        ]);

        $postId = $response->json('data.id');

        $this->getJson('/api/posts')
            ->assertOk()
            ->assertJsonPath('data.0.id', $postId)
            ->assertJsonPath('data.0.content', 'Mon premier post backend.');

        $this->patchJson("/api/posts/{$postId}", ['content' => 'Publication modifiée.'])
            ->assertOk()
            ->assertJsonPath('data.content', 'Publication modifiée.');

        $this->getJson('/api/posts')
            ->assertOk()
            ->assertJsonPath('data.0.id', $postId)
            ->assertJsonPath('data.0.content', 'Publication modifiée.');

        $this->deleteJson("/api/posts/{$postId}")->assertOk();
        $this->assertDatabaseMissing('posts', ['id' => $postId]);
        $this->getJson('/api/posts')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_profile_posts_are_paginated_by_author_without_exposing_private_posts(): void
    {
        $viewer = User::factory()->create();
        $author = User::factory()->create();
        $public = Post::factory()->create(['user_id' => $author->id, 'visibility' => 'public']);
        Post::factory()->create(['user_id' => $author->id, 'visibility' => 'private']);
        Post::factory()->count(12)->create(['user_id' => $viewer->id, 'visibility' => 'public']);
        Sanctum::actingAs($viewer, ['*']);

        $this->getJson('/api/posts?author_id='.$author->id)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $public->id)
            ->assertJsonPath('meta.total', 1);
        $this->getJson('/api/posts?author_id=invalid')->assertUnprocessable();
    }

    public function test_authenticated_user_can_create_post_with_uploaded_image(): void
    {
        Storage::fake('public');
        Storage::fake('private');
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $response = $this->post('/api/posts', [
            'content' => 'Post avec image',
            'media_file' => $this->fakeImageUpload('feed.jpg'),
        ], [
            'Accept' => 'application/json',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.content', 'Post avec image')
            ->assertJsonPath('data.mediaKind', 'image');

        $path = Post::query()->latest()->first()?->media_path;

        $this->assertNotNull($path);
        Storage::disk('private')->assertExists($path);
    }

    public function test_feed_upload_accepts_product_limit_and_rejects_oversize_or_disguised_file(): void
    {
        Storage::fake('public');
        Storage::fake('private');
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $this->post('/api/posts', [
            'content' => 'Image a la limite',
            'media_file' => $this->fakeImageUpload('limit.png')->size(20 * 1024),
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->post('/api/posts', [
            'content' => 'Image trop grande',
            'media_file' => $this->fakeImageUpload('oversize.png')->size((20 * 1024) + 1),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('media_file');

        $this->post('/api/posts', [
            'content' => 'Fichier deguise',
            'media_file' => UploadedFile::fake()->createWithContent('payload.jpg', '<?php echo "not an image";'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('media_file');
    }

    public function test_non_member_is_rejected_before_community_media_is_written(): void
    {
        Storage::fake('public');
        Storage::fake('private');
        $user = User::factory()->create();
        $community = Community::factory()->create();
        Sanctum::actingAs($user, ['*']);

        $this->post('/api/posts', [
            'content' => 'Publication non autorisee',
            'community_id' => $community->id,
            'media_file' => $this->fakeImageUpload('denied.jpg'),
        ], [
            'Accept' => 'application/json',
        ])->assertForbidden();

        $this->assertSame([], Storage::disk('public')->allFiles('feed/posts'));
        $this->assertDatabaseMissing('posts', [
            'community_id' => $community->id,
            'user_id' => $user->id,
        ]);
    }

    public function test_database_failure_after_upload_removes_only_the_new_media(): void
    {
        Storage::fake('public');
        Storage::fake('private');
        Storage::disk('public')->put('feed/posts/existing.jpg', 'existing-content');
        $user = User::factory()->create();
        Sanctum::actingAs($user, ['*']);
        Post::creating(static function (): void {
            throw new RuntimeException('Simulated database failure.');
        });

        $this->post('/api/posts', [
            'content' => 'Publication qui echoue',
            'media_file' => $this->fakeImageUpload('cleanup.jpg'),
        ], [
            'Accept' => 'application/json',
        ])->assertServerError();

        Storage::disk('public')->assertExists('feed/posts/existing.jpg');
        $this->assertSame(
            ['feed/posts/existing.jpg'],
            Storage::disk('public')->allFiles('feed/posts'),
        );
        $this->assertDatabaseCount('posts', 0);
    }

    public function test_authenticated_user_can_create_post_with_uploaded_video_only(): void
    {
        Storage::fake('public');
        Storage::fake('private');
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $response = $this->post('/api/posts', [
            'content' => '',
            'media_file' => UploadedFile::fake()->create('clip.mp4', 1024, 'video/mp4'),
        ], [
            'Accept' => 'application/json',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.mediaKind', 'video');

        $this->assertDatabaseHas('posts', [
            'media_kind' => 'video',
        ]);
    }

    public function test_authenticated_user_can_toggle_like_on_post(): void
    {
        $user = User::factory()->create();
        $post = Post::factory()->create();

        Sanctum::actingAs($user, ['*']);

        $this->postJson("/api/posts/{$post->id}/like", [
            'reaction' => 'love',
        ])
            ->assertOk()
            ->assertJsonPath('data.liked', true)
            ->assertJsonPath('data.userReaction', 'love')
            ->assertJsonPath('data.likes', 1);

        $this->postJson("/api/posts/{$post->id}/like", [
            'reaction' => 'love',
        ])
            ->assertOk()
            ->assertJsonPath('data.liked', false)
            ->assertJsonPath('data.likes', 0);
    }

    public function test_liking_another_users_post_creates_a_notification(): void
    {
        $owner = User::factory()->create();
        $user = User::factory()->create();
        $post = Post::factory()->create([
            'user_id' => $owner->id,
        ]);

        Sanctum::actingAs($user, ['*']);

        $this->postJson("/api/posts/{$post->id}/like")
            ->assertOk();

        $this->assertSame(1, $owner->notifications()->count());
        $this->assertSame('post_like', $owner->notifications()->first()->data['kind']);
    }

    public function test_authenticated_user_can_comment_on_post(): void
    {
        $user = User::factory()->create([
            'name' => 'Comment User',
        ]);
        $post = Post::factory()->create();

        Sanctum::actingAs($user, ['*']);

        $response = $this->postJson("/api/posts/{$post->id}/comments", [
            'body' => 'Voici un commentaire utile.',
            'reaction' => 'happy',
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.body', 'Voici un commentaire utile.')
            ->assertJsonPath('data.reaction', 'happy')
            ->assertJsonPath('data.author.name', 'Comment User');

        $this->assertDatabaseHas('comments', [
            'post_id' => $post->id,
            'user_id' => $user->id,
            'body' => 'Voici un commentaire utile.',
            'reaction' => 'happy',
        ]);
    }

    public function test_authenticated_user_can_reply_to_comment_and_react(): void
    {
        $user = User::factory()->create();
        $post = Post::factory()->create();
        $comment = Comment::factory()->create([
            'post_id' => $post->id,
        ]);

        Sanctum::actingAs($user, ['*']);

        $replyResponse = $this->postJson("/api/posts/{$post->id}/comments", [
            'body' => 'Merci pour le conseil.',
            'parent_id' => $comment->id,
            'reaction' => 'love',
        ]);

        $replyResponse
            ->assertCreated()
            ->assertJsonPath('data.parentId', $comment->id)
            ->assertJsonPath('data.reaction', 'love');

        $replyId = $replyResponse->json('data.id');

        $this->postJson("/api/comments/{$replyId}/reaction", [
            'reaction' => 'wow',
        ])
            ->assertOk()
            ->assertJsonPath('data.reaction', 'wow');
    }

    public function test_authenticated_user_cannot_change_another_users_comment_reaction(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $comment = Comment::factory()->create([
            'user_id' => $owner->id,
            'reaction' => 'love',
        ]);

        Sanctum::actingAs($otherUser, ['*']);

        $this->postJson("/api/comments/{$comment->id}/reaction", [
            'reaction' => 'angry',
        ])->assertForbidden();

        $this->assertDatabaseHas('comments', [
            'id' => $comment->id,
            'reaction' => 'love',
        ]);
    }

    public function test_commenting_another_users_post_creates_a_notification(): void
    {
        $owner = User::factory()->create();
        $user = User::factory()->create([
            'name' => 'Comment User',
        ]);
        $post = Post::factory()->create([
            'user_id' => $owner->id,
        ]);

        Sanctum::actingAs($user, ['*']);

        $this->postJson("/api/posts/{$post->id}/comments", [
            'body' => 'Voici un commentaire utile.',
        ])
            ->assertCreated();

        $this->assertSame(1, $owner->notifications()->count());
        $this->assertSame('post_comment', $owner->notifications()->first()->data['kind']);
    }
}
