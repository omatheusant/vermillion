import { NextResponse } from "next/server";
import { requireCouncilStaff } from "@/lib/council";
import { buildAuthorizeUrl } from "@/lib/discord/api";
import { getDiscordCredentials } from "@/lib/discord/config";
import { OAUTH_CALLBACK_PATH, OAUTH_COOKIE_PATH, OAUTH_STATE_COOKIE } from "@/lib/discord/oauth";
import { getSiteUrl } from "@/lib/site-url";

/**
 * "Conectar com Discord": manda o narrador para a tela de autorização do
 * Discord pedindo identify + guilds + bot. Na mesma tela ele escolhe o
 * servidor e o bot é adicionado com as permissões necessárias.
 */
export async function GET() {
  await requireCouncilStaff();

  const credentials = getDiscordCredentials();
  const siteUrl = await getSiteUrl();
  if (!credentials) {
    return NextResponse.redirect(`${siteUrl}/app/conselho/narracoes?aba=configuracao&discord=sem-credenciais`);
  }

  const state = crypto.randomUUID();
  const response = NextResponse.redirect(buildAuthorizeUrl(credentials, `${siteUrl}${OAUTH_CALLBACK_PATH}`, state));
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: siteUrl.startsWith("https://"),
    path: OAUTH_COOKIE_PATH,
    maxAge: 600,
  });
  return response;
}
