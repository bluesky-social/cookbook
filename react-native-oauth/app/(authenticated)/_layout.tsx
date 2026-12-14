import { Stack } from 'expo-router'
import { PdsClientProvider } from '@/components/PdsClientProvider'

export default function AuthenticatedLayout() {
  return (
    <PdsClientProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </PdsClientProvider>
  )
}
