import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IPollFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError, sleep } from 'n8n-workflow';

export const API = 'https://api.footballfanapp.com';

type Ctx = IExecuteFunctions | IPollFunctions | ILoadOptionsFunctions;

export const requestId = () =>
	`n8n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

interface FullResponse {
	statusCode: number;
	body: IDataObject;
}

async function send(
	ctx: Ctx,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
	headers: IDataObject = {},
): Promise<FullResponse> {
	const options: IHttpRequestOptions = {
		method,
		url: `${API}${path}`,
		json: true,
		returnFullResponse: true,
		ignoreHttpStatusErrors: true,
		headers,
	};
	if (body !== undefined) options.body = body;
	const res = (await ctx.helpers.httpRequestWithAuthentication.call(
		ctx,
		'footballFanOAuth2Api',
		options,
	)) as FullResponse;
	if (res.statusCode >= 400)
		throw new NodeApiError(ctx.getNode(), (res.body ?? {}) as JsonObject, {
			httpCode: String(res.statusCode),
		});
	return res;
}

/**
 * One call as the fan's connected app. A change the fan must allow first comes back as 202 with a
 * request id; we wait up to 60 seconds for the fan to tap Allow in Football Fan, then send it again
 * with the confirmation header.
 */
export async function footballFanRequest(
	ctx: Ctx,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
): Promise<IDataObject> {
	const first = await send(ctx, method, path, body);
	if (first.statusCode !== 202) return first.body ?? {};
	const id = String(first.body.request);
	for (let i = 0; i < 30; i++) {
		await sleep(2000);
		const status = (await send(ctx, 'GET', `/v1/connect/requests/${encodeURIComponent(id)}`)).body;
		if (status.status === 'approved') {
			return (await send(ctx, method, path, body, { 'x-ffa-confirm': id })).body ?? {};
		}
		if (status.status !== 'pending') {
			throw new NodeOperationError(
				ctx.getNode(),
				`The fan did not allow this (${String(status.status)}).`,
			);
		}
	}
	throw new NodeOperationError(
		ctx.getNode(),
		'Still waiting for you to tap Allow in the Football Fan app. Allow it there, then run the step again.',
	);
}
