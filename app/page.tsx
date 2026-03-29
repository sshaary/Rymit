"use client";
import Link from "next/link";
import { dateKeyToday, formatDateLatn, initials } from "@/app/home/utils";
import { ProfileCard } from "@/app/components/ProfileCard";
import { ComposerCard } from "@/app/components/ComposerCard";
import { PostCard } from "@/app/components/PostCard";
import { PostSkeletonList } from "@/app/components/PostSkeletonList";
import { useHomePage } from "@/hooks/useHomePage";

export default function Home() {
  const {
    authLoading,
    ui,
    setPostLang,
    postLang,
    username,
    avatarDataUrl,
    draftUsername,
    setDraftUsername,
    saveUsername,
    avatarInputRef,
    onPickAvatar,
    removeAvatar,
    mood,
    setMood,
    slantMode,
    setSlantMode,
    sortMode,
    setSortMode,
    stats,
    onLogout,
    theme,
    notifications,
    notificationsLoading,
    refetchNotifications,
    todayAttempts,
    todayScore,
    setRefreshKey,
    todayLeaders,
    line1,
    line2,
    setLine1,
    setLine2,
    feedMode,
    setFeedMode,
    searchQuery,
    setSearchQuery,
    searchResults,
    searchLoading,
    clearSearch,
    duetTarget,
    composerRef,
    handleCheck,
    handlePost,
    cancelDuet,
    status,
    clearAll,
    posts,
    mounted,
    likedPostIds,
    duetsByParent,
    hideDuetsFor,
    likedDuetIds,
    toggleLikePost,
    handleCreateDuet,
    toggleHideDuets,
    handleDeletePost,
    toggleLikeDuet,
    handleDeleteDuet,
    totalCount,
    loadingPosts,
    hasMorePosts,
    loadMorePosts,
    loadingMorePosts,
    sentinelRef,
  } = useHomePage();

  if (authLoading) return null;

  return (
    <main className="min-h-screen bg-black text-white">
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-4xl font-bold tracking-tight">{ui.appTitle}</h1>

          <button
            type="button"
            onClick={() => setPostLang((p) => (p === "en" ? "ar" : "en"))}
            className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 hover:bg-slate-700 text-sm"
          >
            {postLang === "en" ? ui.arabicMode : ui.englishMode}
          </button>
        </div>

        <ProfileCard
          username={username}
          avatarDataUrl={avatarDataUrl}
          draftUsername={draftUsername}
          setDraftUsername={setDraftUsername}
          saveUsername={saveUsername}
          avatarInputRef={avatarInputRef}
          onPickAvatar={onPickAvatar}
          removeAvatar={removeAvatar}
          postLang={postLang}
          setPostLang={setPostLang}
          mood={mood}
          setMood={setMood}
          slantMode={slantMode}
          setSlantMode={setSlantMode}
          sortMode={sortMode}
          setSortMode={setSortMode}
          ui={ui}
          stats={stats}
          initials={initials}
          onLogout={() => {
            void onLogout();
          }}
        />

        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24)] sm:p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">{ui.daily}</div>
              <div className="mt-2">
                <span className="text-slate-400">{ui.softSuggestion} </span>
                <span className="font-semibold text-slate-100">{theme}</span>
              </div>

              <div className="mt-3 text-sm text-slate-400">
                Day: {dateKeyToday()} · {ui.attempts} {todayAttempts} · {ui.yourScore} {todayScore}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {ui.scoring} {ui.scoreHint}
              </div>
            </div>

            <div className="min-w-[220px]">
              <div className="text-sm text-slate-400">{ui.leaderboard}</div>
              <div className="mt-2 space-y-1 text-sm">
                {todayLeaders.length === 0 ? (
                  <div className="text-slate-500">-</div>
                ) : (
                  todayLeaders.map((r, idx) => (
                    <div key={r.user} className="flex items-center justify-between">
                      <div className="text-slate-200">
                        {idx + 1}. {r.user}
                      </div>
                      <div className="text-slate-300 font-semibold">{r.score}</div>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => setRefreshKey((k) => k + 1)}
                className="mt-3 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
              >
                {ui.refresh}
              </button>

              <div className="mt-2 text-xs text-slate-500">Ranked by total likes received on posts.</div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24)] sm:p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Notifications</div>
              <div className="mt-2 text-lg font-semibold text-slate-100">Activity on your posts</div>
            </div>
            <button
              type="button"
              onClick={() => {
                void refetchNotifications();
              }}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
            >
              Refresh
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {notificationsLoading ? (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 px-4 py-3 text-sm text-slate-400">
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-950/70 px-4 py-3 text-sm text-slate-500">
                No notifications yet.
              </div>
            ) : (
              notifications.map((notification) => {
                const href = notification.postId ? `/p/${encodeURIComponent(notification.postId)}` : "/";
                const text =
                  notification.type === "post_like"
                    ? `@${notification.actorUsername} liked your post`
                    : `@${notification.actorUsername} created a duet on your post`;

                return (
                  <Link
                    key={notification.id}
                    href={href}
                    className="flex items-center gap-3 rounded-2xl border border-slate-800/80 bg-slate-950/70 px-4 py-3 transition hover:border-slate-700 hover:bg-slate-900"
                  >
                    {notification.actorAvatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={notification.actorAvatarUrl}
                        alt="avatar"
                        className="h-10 w-10 rounded-full border border-slate-700 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-sm font-semibold">
                        {initials(notification.actorUsername)}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="text-sm text-slate-100">{text}</div>
                      <div className="mt-1 text-xs text-slate-500">{formatDateLatn(new Date(notification.createdAt).getTime())}</div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-slate-800 bg-slate-950/50 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.24)] sm:p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Discover</div>
              <div className="mt-2 text-lg font-semibold text-slate-100">Search users and posts</div>
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700"
              >
                Clear search
              </button>
            )}
          </div>

          <div className="mt-5">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search @username or post text"
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 px-4 py-3.5 text-slate-100 outline-none transition focus:border-slate-500 focus:bg-slate-900"
            />
          </div>

          {searchQuery.trim() && (
            <div className="mt-4 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-3">
              {searchLoading ? (
                <div className="px-2 py-3 text-sm text-slate-400">Searching...</div>
              ) : searchResults.length === 0 ? (
                <div className="px-2 py-3 text-sm text-slate-500">No results found.</div>
              ) : (
                <div className="space-y-2">
                  {searchResults.map((result) =>
                    result.type === "user" ? (
                      <Link
                        key={`user-${result.id}`}
                        href={`/u/${encodeURIComponent(result.username)}`}
                        className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/70 px-3 py-3 transition hover:border-slate-700 hover:bg-slate-900"
                      >
                        {result.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={result.avatarUrl}
                            alt="avatar"
                            className="h-10 w-10 rounded-full border border-slate-700 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-sm font-semibold">
                            {initials(result.username)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-100">@{result.username}</div>
                          <div className="text-xs text-slate-500">User profile</div>
                        </div>
                      </Link>
                    ) : (
                      <Link
                        key={`post-${result.id}`}
                        href={`/p/${encodeURIComponent(result.id)}`}
                        className="block rounded-2xl border border-slate-800 bg-slate-950/70 px-4 py-3 transition hover:border-slate-700 hover:bg-slate-900"
                      >
                        <div className="text-xs text-slate-500">@{result.username}</div>
                        <div className="mt-1 text-sm text-slate-100">{result.line1}</div>
                        <div className="mt-1 text-sm text-slate-400">{result.line2}</div>
                      </Link>
                    )
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div ref={composerRef}>
          <ComposerCard
            line1={line1}
            line2={line2}
            setLine1={setLine1}
            setLine2={setLine2}
            duetTargetUser={duetTarget?.user}
            onCancelDuet={cancelDuet}
            handleCheck={handleCheck}
            handlePost={handlePost}
            status={status}
            ui={ui}
          />
        </div>

        <div className="mt-12 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Feed</div>
            <h2 className="mt-2 text-2xl font-semibold text-slate-100">{ui.recent}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFeedMode(feedMode === "list" ? "focus" : "list")}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
            >
              {feedMode === "focus" ? "List mode" : "Focus mode"}
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 active:scale-[0.99]"
            >
              {ui.clear}
            </button>
          </div>
        </div>

        {loadingPosts && posts.length === 0 ? (
          <PostSkeletonList count={3} />
        ) : feedMode === "focus" ? (
          <div className="mt-5 h-screen snap-y snap-mandatory overflow-y-auto rounded-3xl border border-slate-800 bg-slate-950/30">
            {posts.length === 0 ? (
              <div className="flex min-h-screen snap-start items-center justify-center px-5 text-center text-slate-400">
                {postLang === "ar"
                  ? "لا توجد منشورات بعد — اكتب سطرين وانشرهما."
                  : "No posts yet — write two lines and post them."}
              </div>
            ) : (
              posts.map((p) => (
                <div
                  key={p.id}
                  className="flex min-h-screen snap-start items-center justify-center px-4 py-6 sm:px-6"
                >
                  <div className="w-full max-w-3xl">
                    <PostCard
                      post={p}
                      mounted={mounted}
                      username={username}
                      liked={likedPostIds.has(p.id)}
                      duetsForPost={duetsByParent[p.id] || []}
                      hideDuets={!!hideDuetsFor[p.id]}
                      likedDuetIds={likedDuetIds}
                      onToggleLike={toggleLikePost}
                      onCreateDuet={handleCreateDuet}
                      onToggleHideDuets={toggleHideDuets}
                      onDeletePost={handleDeletePost}
                      onToggleLikeDuet={toggleLikeDuet}
                      onDeleteDuet={handleDeleteDuet}
                      ui={ui}
                      formatDateLatn={formatDateLatn}
                      initials={initials}
                    />
                  </div>
                </div>
              ))
            )}
            <div ref={sentinelRef} className="h-6 w-full" />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {posts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 px-5 py-8 text-center text-slate-400">
                {postLang === "ar"
                  ? "لا توجد منشورات بعد — اكتب سطرين وانشرهما."
                  : "No posts yet — write two lines and post them."}
              </div>
            ) : (
              posts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  mounted={mounted}
                  username={username}
                  liked={likedPostIds.has(p.id)}
                  duetsForPost={duetsByParent[p.id] || []}
                  hideDuets={!!hideDuetsFor[p.id]}
                  likedDuetIds={likedDuetIds}
                  onToggleLike={toggleLikePost}
                  onCreateDuet={handleCreateDuet}
                  onToggleHideDuets={toggleHideDuets}
                  onDeletePost={handleDeletePost}
                  onToggleLikeDuet={toggleLikeDuet}
                  onDeleteDuet={handleDeleteDuet}
                  ui={ui}
                  formatDateLatn={formatDateLatn}
                  initials={initials}
                />
              ))
            )}
          </div>
        )}
        {posts.length > 0 && (
          <div className="mt-7 flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3.5">
            <div className="text-sm text-slate-300">
              {posts.length} / {totalCount} posts
            </div>

            {hasMorePosts && (
              <button
                type="button"
                onClick={loadMorePosts}
                disabled={loadingMorePosts}
                className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loadingMorePosts ? "Loading more..." : "Load more"}
              </button>
            )}
          </div>
        )}
        {feedMode !== "focus" && <div ref={sentinelRef} className="h-6 w-full" />}
        <div className="h-10" />
      </div>
    </main>
  );
}
