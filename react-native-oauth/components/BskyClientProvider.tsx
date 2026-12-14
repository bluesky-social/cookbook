import { PropsWithChildren, createContext, useContext, useMemo } from 'react'
import { Client } from '@atproto/lex-client'
import { useSession } from './SessionProvider'

/**
 * An unauthenticated {@link Client} instance, that can be used to perform
 * unauthenticated requests directly towards the Bluesky API.
 */
const unauthenticatedClient = new Client('https://api.bsky.app')

const BskyClientContext = createContext(unauthenticatedClient)

export function BskyClientProvider({ children }: PropsWithChildren) {
  const { session } = useSession()

  /**
   * A client that will perform authenticated requests towards the Bluesky
   * API, by proxying requests through the user's PDS.
   *
   * @note Requires that at least one `rpc:` OAuth scope with
   * `aud=did:web:api.bsky.app#bsky_appview` is granted during the OAuth flow,
   * otherwise the PDS will reject any proxying attempts.
   */
  const authenticatedClient = useMemo(() => {
    if (!session) return null
    return new Client(session, {
      service: 'did:web:api.bsky.app#bsky_appview',
    })
  }, [session])

  return (
    <BskyClientContext.Provider
      value={authenticatedClient || unauthenticatedClient}
    >
      {children}
    </BskyClientContext.Provider>
  )
}

/**
 * Returns an unauthenticated {@link Client} to perform requests towards the
 * Bluesky API. Using an unauthenticated client will result in faster requests
 * (since no proxying will be involved), but only public data can be accessed.
 */
export function useUnauthenticatedBskyClient() {
  return unauthenticatedClient
}

/**
 * Returns a {@link Client} to perform requests towards the Bluesky API. Use
 * {@link Client.did `client.did`} to determine if the client is authenticated
 * or not (if `undefined`, the client is unauthenticated).
 */
export function useBskyClient() {
  return useContext(BskyClientContext)
}

/**
 * Like {@link useBskyClient}, but will throw if the client is not
 * authenticated (i.e. used from non-logged in routes). Allows to retrieve the
 * currently authenticated user's DID by accessing
 * {@link Client.did `client.did`}.
 */
export function useAuthenticatedBskyClient() {
  const client: Client = useBskyClient()
  client.assertAuthenticated()
  return client
}
