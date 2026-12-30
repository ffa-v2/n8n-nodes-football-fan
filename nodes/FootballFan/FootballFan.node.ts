import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { footballFanRequest, requestId } from './GenericFunctions';

const short = (text: unknown, fallback: string) => {
	const s = typeof text === 'string' ? text.trim().replace(/\s+/g, ' ') : '';
	if (!s) return fallback;
	return s.length > 60 ? `${s.slice(0, 57)}…` : s;
};

/** Football Fan actions: publish, edit and delete posts; comment, reply and hide comments; post stats. */
export class FootballFan implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Football Fan',
		name: 'footballFan',
		icon: { light: 'file:footballfan.svg', dark: 'file:footballfan.dark.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Publish and manage your posts on Football Fan',
		defaults: { name: 'Football Fan' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'footballFanOAuth2Api', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Comment', value: 'comment' },
					{ name: 'Post', value: 'post' },
				],
				default: 'post',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['post'] } },
				options: [
					{ name: 'Delete', value: 'deletePost', action: 'Delete a post' },
					{ name: 'Edit Caption', value: 'editCaption', action: 'Edit a post caption' },
					{ name: 'Get Stats', value: 'stats', action: 'Get the stats of a post' },
					{ name: 'Publish', value: 'createPost', action: 'Publish a post' },
				],
				default: 'createPost',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['comment'] } },
				options: [
					{ name: 'Create', value: 'reply', action: 'Comment on a post or reply to a comment' },
					{ name: 'Hide', value: 'hideComment', action: 'Hide a comment on your post' },
				],
				default: 'reply',
			},
			{
				displayName: 'Caption',
				name: 'caption',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
				required: true,
				description: 'The text of the post, up to 2,200 characters',
				displayOptions: { show: { operation: ['createPost', 'editCaption'] } },
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { operation: ['createPost'] } },
				options: [
					{
						displayName: 'Media URL',
						name: 'mediaUrl',
						type: 'string',
						default: '',
						description:
							'Public https link to a photo, video or audio file. Leave empty for a text post.',
					},
					{
						displayName: 'Media Type',
						name: 'mediaKind',
						type: 'options',
						options: [
							{ name: 'Audio', value: 'audio' },
							{ name: 'Photo', value: 'image' },
							{ name: 'Video', value: 'video' },
						],
						default: 'video',
					},
					{
						displayName: 'Publish At',
						name: 'publishAt',
						type: 'dateTime',
						default: '',
						description: 'Optional: from 5 minutes to 30 days ahead. Leave empty to publish now.',
					},
					{
						displayName: 'I Made This or Have the Rights to Share It',
						name: 'rights',
						type: 'boolean',
						default: false,
						description:
							'Whether you made the media or have the rights to share it. Needed for a photo, video or audio post.',
					},
				],
			},
			{
				displayName: 'Post Name or ID',
				name: 'postId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getPosts' },
				default: '',
				required: true,
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				displayOptions: { show: { operation: ['editCaption', 'deletePost', 'reply', 'stats'] } },
			},
			{
				displayName: 'Text',
				name: 'text',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				required: true,
				displayOptions: { show: { operation: ['reply'] } },
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: { operation: ['reply'] } },
				options: [
					{
						displayName: 'Reply To Comment Name or ID',
						name: 'parentId',
						type: 'options',
						typeOptions: { loadOptionsMethod: 'getComments' },
						default: '',
						description:
							'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
					},
				],
			},
			{
				displayName: 'Comment Name or ID',
				name: 'commentId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getComments' },
				default: '',
				required: true,
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
				displayOptions: { show: { operation: ['hideComment'] } },
			},
		],
	};

	methods = {
		loadOptions: {
			async getPosts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const { items } = (await footballFanRequest(this, 'GET', '/v1/connect/events/posts')) as {
					items: IDataObject[];
				};
				return items.map((x) => ({
					name: short(x.text, 'Post without a caption'),
					value: String(x.postId),
				}));
			},
			async getComments(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const { items } = (await footballFanRequest(
					this,
					'GET',
					'/v1/connect/events/comments',
				)) as { items: IDataObject[] };
				return items.map((x) => ({
					name: `@${String(x.username)}: ${short(x.text, '…')}`,
					value: String(x.id),
				}));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];
		const enc = encodeURIComponent;
		for (let i = 0; i < items.length; i++) {
			try {
				const op = this.getNodeParameter('operation', i) as string;
				const str = (name: string) => String(this.getNodeParameter(name, i, '') ?? '');
				const extra = (
					op === 'createPost'
						? this.getNodeParameter('additionalFields', i, {})
						: op === 'reply'
							? this.getNodeParameter('options', i, {})
							: {}
				) as IDataObject;
				const opt = (name: string) => String(extra[name] ?? '');
				let res: IDataObject;
				if (op === 'createPost') {
					const publishAt = opt('publishAt');
					const base: IDataObject = {
						caption: str('caption'),
						clientRequestId: requestId(),
						...(publishAt ? { publishAt: new Date(publishAt).toISOString() } : {}),
					};
					if (!opt('mediaUrl')) {
						res = await footballFanRequest(this, 'POST', '/v1/posts', {
							...base,
							type: 'text',
							rightsDeclared: false,
						});
					} else {
						if (extra.rights !== true) {
							throw new NodeOperationError(
								this.getNode(),
								'Confirm you made this or have the rights to share it.',
								{ itemIndex: i },
							);
						}
						const kind = opt('mediaKind') || 'video';
						const upload = await footballFanRequest(this, 'POST', '/v1/uploads/from-url', {
							url: opt('mediaUrl'),
							kind,
						});
						res = await footballFanRequest(this, 'POST', '/v1/posts', {
							...base,
							type: kind === 'image' ? 'photo' : kind,
							mediaAssetIds: [upload.assetId],
							rightsDeclared: true,
						});
					}
				} else if (op === 'editCaption') {
					res = await footballFanRequest(this, 'PATCH', `/v1/posts/${enc(str('postId'))}`, {
						caption: str('caption'),
					});
				} else if (op === 'deletePost') {
					await footballFanRequest(this, 'DELETE', `/v1/posts/${enc(str('postId'))}`);
					res = { deleted: true, postId: str('postId') };
				} else if (op === 'reply') {
					const parentId = opt('parentId');
					res = await footballFanRequest(this, 'POST', `/v1/posts/${enc(str('postId'))}/comments`, {
						body: str('text'),
						clientRequestId: requestId(),
						...(parentId ? { parentId } : {}),
					});
				} else if (op === 'hideComment') {
					await footballFanRequest(this, 'DELETE', `/v1/comments/${enc(str('commentId'))}`);
					res = { hidden: true, commentId: str('commentId') };
				} else {
					res = await footballFanRequest(this, 'GET', `/v1/posts/${enc(str('postId'))}/stats`);
				}
				out.push({ json: res, pairedItem: { item: i } });
			} catch (error) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}
		return [out];
	}
}
