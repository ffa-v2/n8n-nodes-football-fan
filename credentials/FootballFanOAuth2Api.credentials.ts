import type { Icon, ICredentialType, INodeProperties } from 'n8n-workflow';

/**
 * Football Fan OAuth 2 with PKCE. The fan asks for an app on Settings › Developers (return address:
 * their n8n's /rest/oauth2-credential/callback), Football Fan approves it, and the fan pastes the
 * client ID and secret here.
 */
export class FootballFanOAuth2Api implements ICredentialType {
	name = 'footballFanOAuth2Api';

	extends = ['oAuth2Api'];

	displayName = 'Football Fan OAuth2 API';

	icon: Icon = { light: 'file:footballfan.svg', dark: 'file:footballfan.dark.svg' };

	documentationUrl = 'https://github.com/ffa-v2/n8n-nodes-football-fan#credentials';

	properties: INodeProperties[] = [
		{ displayName: 'Grant Type', name: 'grantType', type: 'hidden', default: 'pkce' },
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: 'https://app.footballfanapp.com/connect',
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: 'https://api.footballfanapp.com/oauth/token',
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'hidden',
			default: 'posts.write comments stats.read wallet.read',
		},
		{
			displayName: 'Auth URI Query Parameters',
			name: 'authQueryParameters',
			type: 'hidden',
			default: '',
		},
		{ displayName: 'Authentication', name: 'authentication', type: 'hidden', default: 'body' },
	];
}
