import { useParams } from "@solidjs/router";

import { CosignPage } from "~/components/create/cosign-page";

// Where a co-founder signs a launch's terms, `/create/<invite>`. The link is
// all it takes to read them, so the page asks search engines to stay away.

export default function CosignRoute() {
  const params = useParams<{ id: string }>();
  return <CosignPage id={params.id} />;
}
