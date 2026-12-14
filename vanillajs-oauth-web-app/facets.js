// Minimal rich text facet detection for Bluesky posts: mentions, links and
// hashtags. Facet indices are UTF-8 byte offsets, while JavaScript strings are
// indexed by UTF-16 code units, so offsets are converted with a TextEncoder.
//
// See https://docs.bsky.app/docs/advanced-guides/post-richtext for details.

const encoder = new TextEncoder();
const utf8Offset = (text, index) => encoder.encode(text.slice(0, index)).length;

const MENTION_REGEX = /(^|\s|\()@([a-zA-Z0-9.-]+)\b/g;
const URL_REGEX = /(^|\s|\()(https?:\/\/\S+)/gi;
const TAG_REGEX = /(^|\s)[#＃]([^\s­⁠ ​‌‍⃢]*[^\d\s\p{P}­⁠ ​‌‍⃢]+[^\s­⁠ ​‌‍⃢]*)/gu;

/**
 * @param {string} text - The post text
 * @param {(handle: string) => Promise<string>} resolveHandle - Resolves a handle to a DID
 * @returns {Promise<object[]>} The `app.bsky.richtext.facet` objects for the post
 */
export async function detectFacets(text, resolveHandle) {
	const facets = [];
	const addFacet = (start, end, feature) => facets.push({
		index: { byteStart: utf8Offset(text, start), byteEnd: utf8Offset(text, end) },
		features: [feature],
	});

	for (const match of text.matchAll(MENTION_REGEX)) {
		const handle = match[2];
		if (!handle.includes('.')) continue;
		const did = await resolveHandle(handle).catch(() => undefined);
		if (!did) continue; // skip handles that don't resolve
		const start = match.index + match[1].length;
		addFacet(start, start + 1 + handle.length, { $type: 'app.bsky.richtext.facet#mention', did });
	}

	for (const match of text.matchAll(URL_REGEX)) {
		let uri = match[2];
		// Strip trailing punctuation, and a closing paren unless the URL has an opening one
		uri = uri.replace(/[.,;:!?]+$/, '');
		if (uri.endsWith(')') && !uri.includes('(')) uri = uri.slice(0, -1).replace(/[.,;:!?]+$/, '');
		const start = match.index + match[1].length;
		addFacet(start, start + uri.length, { $type: 'app.bsky.richtext.facet#link', uri });
	}

	for (const match of text.matchAll(TAG_REGEX)) {
		const tag = match[2].replace(/\p{P}+$/u, '');
		if (tag.length === 0 || tag.length > 64) continue;
		const start = match.index + match[1].length;
		addFacet(start, start + 1 + tag.length, { $type: 'app.bsky.richtext.facet#tag', tag });
	}

	return facets.sort((a, b) => a.index.byteStart - b.index.byteStart);
}
