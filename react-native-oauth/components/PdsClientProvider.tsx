import { PropsWithChildren, createContext, useContext, useMemo } from 'react'
import { Client } from '@atproto/lex-client'
import { useSession } from './SessionProvider'

export const PdsClientContext = createContext<Client | null>(null)

export function PdsClientProvider({ children }: PropsWithChildren) {
  const { session } = useSession()

  const client = useMemo<Client | null>(() => {
    if (!session) return null
    return new Client(session)
  }, [session])

  return (
    <PdsClientContext.Provider value={client}>
      {children}
    </PdsClientContext.Provider>
  )
}

/**
 * Returns an authenticated {@link Client} to perform requests towards the
 * user's PDS. Will throw if used outside of an authenticated context. Use
 * {@link Client.assertDid `client.assertDid`} to get the user's DID.
 */
export function usePdsClient(): Client {
  const client = useContext(PdsClientContext)
  if (client) return client

  throw new Error(
    'usePdsClient should only be used from authenticated contexts',
  )
}
