import type {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

import { footballFanRequest } from './GenericFunctions';

/** Polls the fan's newest posts, comments on them or gifts on them, and emits only items not seen before. */
export class FootballFanTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Football Fan Trigger',
		name: 'footballFanTrigger',
		icon: { light: 'file:footballfan.svg', dark: 'file:footballfan.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description: 'Starts a workflow on a new post, comment or gift on Football Fan',
		defaults: { name: 'Football Fan Trigger' },
		polling: true,
		usableAsTool: false,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'footballFanOAuth2Api', required: true }],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				options: [
					{ name: 'New Comment on My Posts', value: 'comments' },
					{ name: 'New Gift on My Posts', value: 'gifts' },
					{ name: 'New Post (Mine)', value: 'posts' },
				],
				default: 'comments',
			},
		],
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as string;
		const data = this.getWorkflowStaticData('node') as { seen?: string[] };
		const { items } = (await footballFanRequest(
			this,
			'GET',
			`/v1/connect/events/${encodeURIComponent(event)}`,
		)) as {
			items: IDataObject[];
		};
		const manual = this.getMode() === 'manual';
		const seen = new Set(data.seen ?? []);
		const first = data.seen === undefined;
		if (!manual) data.seen = items.map((x) => String(x.id));
		// The first run only remembers what is there, so old items don't flood the workflow.
		if (first && !manual) return null;
		const fresh = manual ? items.slice(0, 1) : items.filter((x) => !seen.has(String(x.id)));
		return fresh.length ? [this.helpers.returnJsonArray(fresh.reverse())] : null;
	}
}
