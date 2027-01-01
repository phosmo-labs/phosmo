import { Meta, Title } from "@solidjs/meta";
import { useLocation } from "@solidjs/router";
import { Show } from "solid-js";
import { env } from "virtual:solid-env/client";

import { type PreviewPicture, sitePicture, wholeUrl } from "~/lib/link-preview";

// A page's title and description, once for the browser's tab and search results
// and once more for the preview a shared link gets on X, Telegram or Discord
// (`og:`, which X reads too). App.tsx sets the site's own with SiteMeta; a page's
// PageMeta replaces what it gives and keeps the rest. Of each tag only the last
// one rendered is in the page.

type PageMetaProps = {
  /** Without "- Phosmo", which every page but the site itself gets. */
  title: string;
  /**
   * The preview's title, for a page whose own has text from its address: anyone
   * could write a link that shows their words under our name and picture.
   */
  previewTitle?: string;
  /** What search results and previews say under the title; the site's own without one. */
  description?: string;
  /** The preview's picture, when the page has one of its own. */
  picture?: PreviewPicture;
};

export function PageMeta(props: PageMetaProps) {
  const named = (title: string) => `${title} - ${env.VITE_APP_NAME}`;
  return (
    <Tags
      {...props}
      title={named(props.title)}
      previewTitle={named(props.previewTitle ?? props.title)}
    />
  );
}

/** What every page has until it sets its own. */
export function SiteMeta() {
  const location = useLocation();
  return (
    <>
      <Tags
        title={env.VITE_APP_NAME}
        description="Transparent, non-custodial launches for community tokens on Monad. Every pool is locked for good, and every token shows its score."
        picture={sitePicture}
      />
      <Meta property="og:type" content="website" />
      <Meta property="og:site_name" content={env.VITE_APP_NAME} />
      <Show when={wholeUrl(location.pathname)}>
        {(url) => <Meta property="og:url" content={url()} />}
      </Show>
    </>
  );
}

function Tags(props: PageMetaProps) {
  return (
    <>
      <Title>{props.title}</Title>
      <Meta property="og:title" content={props.previewTitle ?? props.title} />
      <Show when={props.description}>
        {(description) => (
          <>
            <Meta name="description" content={description()} />
            <Meta property="og:description" content={description()} />
          </>
        )}
      </Show>
      <Show when={props.picture}>{(picture) => <Picture picture={picture()} />}</Show>
    </>
  );
}

/** Previews take only whole addresses, so without the site's origin there is no picture. */
function Picture(props: { picture: PreviewPicture }) {
  return (
    <Show when={wholeUrl(props.picture.path)}>
      {(url) => (
        <>
          <Meta property="og:image" content={url()} />
          <Meta property="og:image:width" content={String(props.picture.width)} />
          <Meta property="og:image:height" content={String(props.picture.height)} />
          <Meta property="og:image:alt" content={props.picture.alt} />
          {/* X shows the picture small unless asked. */}
          <Meta name="twitter:card" content="summary_large_image" />
        </>
      )}
    </Show>
  );
}
