import { type RouteDefinition, useParams } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";
import { createMemo, Loading, Show } from "solid-js";

import { BackLink } from "~/components/app/back-link";
import { ProfileNotFound, ProfilePage, ProfileSkeleton } from "~/components/profile/profile-page";
import { walletFromParam } from "~/lib/profile";
import { getProfile } from "~/lib/profile-queries";

// A wallet's public page, `/wallet/<address>` (walletHref in lib/profile.ts).
// Every address has one: a wallet that launched nothing says so.

export const route = {
  preload: ({ params }) => {
    const address = walletFromParam(params.address);
    if (!address) return httpStatus(404);
    void getProfile(address);
  },
} satisfies RouteDefinition;

export default function WalletRoute() {
  const params = useParams<{ address: string }>();
  const address = createMemo(() => walletFromParam(params.address));
  const profile = createMemo(() => {
    const wallet = address();
    return wallet ? getProfile(wallet) : null;
  });
  return (
    <main class="mx-auto flex w-full max-w-[63rem] flex-col gap-4 px-4 pt-5 pb-16 md:gap-6 md:px-6 md:pt-7">
      <BackLink />
      <Loading on={address()} fallback={<ProfileSkeleton />}>
        <Show when={profile()} fallback={<Missing />}>
          {(found) => <ProfilePage profile={found()} />}
        </Show>
      </Loading>
    </main>
  );
}

function Missing() {
  // During SSR only, and only while the response hasn't started.
  httpStatus(404);
  return <ProfileNotFound />;
}
