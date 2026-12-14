import { BrowserOAuthClient } from '@atproto/oauth-client-browser'
import { Client } from '@atproto/lex-client'
import { l } from '@atproto/lex-schema'
import { detectFacets } from './facets.js'

// Schemas for the XRPC queries this app calls. With a build step, these would
// be generated from the published Lexicons by the `lex` CLI from @atproto/lex
// (`lex install` + `lex build`). Here they're declared by hand, covering just
// the output fields the app uses.
const getSession = l.query(
	'com.atproto.server.getSession',
	l.params(),
	l.jsonPayload({ did: l.string({ format: 'did' }), handle: l.string({ format: 'handle' }) }),
);
const resolveHandle = l.query(
	'com.atproto.identity.resolveHandle',
	l.params({ handle: l.string({ format: 'handle' }) }),
	l.jsonPayload({ did: l.string({ format: 'did' }) }),
);

function buildClientID() {
	const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
	if (isLocal) {
		// see https://atproto.com/specs/oauth#localhost-client-development
		return `http://localhost?${new URLSearchParams({
			scope: "atproto repo:app.bsky.feed.post?action=create",
			redirect_uri: Object.assign(new URL(window.location.origin), { hostname: '127.0.0.1' }).href,
		})}`
	}
	return `https://${window.location.host}/oauth-client-metadata.json`
}
const clientId = buildClientID();

let oac; // undefined | BrowserOAuthClient
let session; // undefined | OAuthSession   (gets assigned after successful auth)
let client; // undefined | Client   (gets assigned after successful auth)

// If there was an existing OAuth session, we restore it.
// Otherwise, we present the login UI to the user.
async function init() {
	/* Set up form/button handlers */
	document.getElementById("login-form").onsubmit = function(e) {
		e.preventDefault();
		doLogin(e.target.username.value);
	}

	document.getElementById("bsky-button").onclick = function() {
		doLogin("https://bsky.social");
	}

	document.getElementById("post-form").onsubmit = function(e) {
		e.preventDefault();
		doPost(document.getElementById("post-text").value);
	}

	document.getElementById("logout-nav").onclick = function() {
		oac.revoke(client.did);
		window.location.reload();
	}

	/* Set up the OAuth client */
	try {
		oac = await BrowserOAuthClient.load({
			clientId, // Note: This involves fetching the metadata document. See https://github.com/bluesky-social/atproto/tree/main/packages/oauth/oauth-client-browser#client-metadata for how to avoid this extra round-trip.
			handleResolver: 'https://bsky.social',
		});
		const result = await oac.init();

		if (result) {
			const { state } = result
			session = result.session
			if (state != null) {
				console.log(`${session.sub} was successfully authenticated (state: ${state})`)
			} else {
				console.log(`${session.sub} was restored (last active session)`)
			}

			client = new Client(session);

			const { handle } = await client.call(getSession, {});

			document.getElementById("welcome-message").innerText = `@${handle}`;
			document.getElementById("post-container").style.display = "inherit"; // unhide
			document.getElementById("logout-nav").style.display = "inherit"; // unhide
		} else { // there is no existing session
			document.getElementById("login-container").style.display = "inherit"; // unhide
		}
	} catch (error) {
		const msg = `An error occured: ${error}`;
		document.getElementById("loading-error").innerText = msg;
		document.getElementById("loading-error").style.display = "inherit"; // unhide
		return;
	}

	document.getElementById("loading-spinner").style.display = "none";
	console.log("init done");
}

async function doLogin(identifier) {
	const loginButton = document.getElementById("login-button");
	loginButton.setAttribute("aria-busy", "true");
	try {
		await oac.signIn(identifier, {
			state: 'some value needed later',
			signal: new AbortController().signal, // Optional, allows to cancel the sign in (and destroy the pending authorization, for better security)
		})
		console.log('Never executed');
	} catch (err) {
		document.getElementById("login-form-error").innerText = `Login error: ${err}`;
	}
	loginButton.removeAttribute("aria-busy");
}

async function doPost(message) {
	const postButton = document.getElementById("post-button");
	postButton.setAttribute("aria-busy", "true");

	let atUri;
	try {
		// Detect mentions, links and hashtags. Mentioned handles are resolved to DIDs via the user's PDS.
		const facets = await detectFacets(message, async (handle) => {
			const { did } = await client.call(resolveHandle, { handle });
			return did;
		});

		const res = await client.createRecord({
			$type: 'app.bsky.feed.post',
			text: message,
			facets,
			createdAt: new Date().toISOString(),
		});
		atUri = res.body.uri;
	} catch (err) {
		document.getElementById("post-form-error").innerText = `${err}`;
		postButton.removeAttribute("aria-busy");
		return;
	}

	const [uriRepo, uriCollection, uriRkey] = atUri.split('/').slice(2);
	const pdsHost = (await session.getTokenInfo()).aud;

	// hide the "post" screen
	postButton.removeAttribute("aria-busy");
	document.getElementById("post-container").style.display = "none";

	// show the "success" screen
	document.getElementById("success-pds").href = `${pdsHost}xrpc/com.atproto.repo.getRecord?repo=${uriRepo}&collection=app.bsky.feed.post&rkey=${uriRkey}`;
	document.getElementById("success-bsky").href = `https://bsky.app/profile/${uriRepo}/post/${uriRkey}`;
	document.getElementById("success-blacksky").href = `https://blacksky.community/profile/${uriRepo}/post/${uriRkey}`;
	document.getElementById("success-pdsls").href = `https://pdsls.dev/${atUri}`;
	document.getElementById("success-container").style.display = "inherit"; // unhide
}

document.addEventListener('DOMContentLoaded', init);
