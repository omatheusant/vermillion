import { NextResponse, type NextRequest } from "next/server";
import { requireCouncilStaff } from "@/lib/council";
import {
  ADMINISTRATOR,
  MANAGE_GUILD,
  exchangeOAuthCode,
  getOAuthUser,
  getOAuthUserGuilds,
  revokeOAuthToken,
} from "@/lib/discord/api";
import { getDiscordCredentials } from "@/lib/discord/config";
import { loadBotSettings } from "@/lib/discord/settings";
import { getSiteUrl } from "@/lib/site-url";
import { OAUTH_CALLBACK_PATH, OAUTH_COOKIE_PATH, OAUTH_STATE_COOKIE } from "@/lib/discord/oauth";

/**
 * Volta do Discord: confere o state (CSRF), troca o code, confirma que
 * quem autorizou pode gerenciar o servidor escolhido e grava o servidor
 * em discord_bot_settings. O token do usuário não é guardado.
 */
export async function GET(request: NextRequest) {
  const { supabase, user } = await requireCouncilStaff();
  const siteUrl = await getSiteUrl();
  const params = request.nextUrl.searchParams;
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  const finish = (status: string) => {
    const response = NextResponse.redirect(`${siteUrl}/app/conselho/narracoes?aba=configuracao&discord=${status}`);
    response.cookies.set(OAUTH_STATE_COOKIE, "", { path: OAUTH_COOKIE_PATH, maxAge: 0 });
    return response;
  };

  if (params.get("error")) return finish("cancelado");

  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state || !expectedState || state !== expectedState) return finish("erro-sessao");

  const credentials = getDiscordCredentials();
  if (!credentials) return finish("sem-credenciais");

  let accessToken: string | null = null;
  try {
    const token = await exchangeOAuthCode(credentials, code, `${siteUrl}${OAUTH_CALLBACK_PATH}`);
    accessToken = token.access_token;
    if (!token.guild) return finish("sem-servidor");

    const [discordUser, guilds] = await Promise.all([getOAuthUser(accessToken), getOAuthUserGuilds(accessToken)]);
    const guild = guilds.find((g) => g.id === token.guild!.id);
    const permissions = BigInt(guild?.permissions ?? "0");
    const canManage =
      Boolean(guild?.owner) ||
      (permissions & ADMINISTRATOR) === ADMINISTRATOR ||
      (permissions & MANAGE_GUILD) === MANAGE_GUILD;
    if (!canManage) return finish("sem-permissao");

    const previous = await loadBotSettings(supabase);
    const sameGuild = previous?.guild_id === token.guild.id;

    const { error } = await supabase
      .from("discord_bot_settings")
      .update({
        guild_id: token.guild.id,
        guild_name: token.guild.name,
        connected_by: user.id,
        connected_by_discord_id: discordUser.id,
        connected_by_discord_username: discordUser.username,
        connected_at: new Date().toISOString(),
        // Servidor novo: categoria/canal/cargo do antigo não valem mais.
        ...(sameGuild
          ? {}
          : { narration_category_id: null, panel_channel_id: null, narrator_role_id: null, panel_message_id: null }),
      })
      .eq("id", true);
    if (error) throw error;

    return finish("conectado");
  } catch (error) {
    console.error("[discord-narration] oauth", error);
    return finish("erro");
  } finally {
    if (accessToken) await revokeOAuthToken(credentials, accessToken);
  }
}
