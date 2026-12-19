import { html } from "@/modules/cockpit/server/http";
import { signInPage } from "@/modules/cockpit/server/pages";

export const dynamic = "force-dynamic";
const page = () => html(signInPage());

/** GET /cockpit/sign-in — staff sign-in. A POST (a click before the script ran) just shows the page again. */
export const GET = page;
export const POST = page;
