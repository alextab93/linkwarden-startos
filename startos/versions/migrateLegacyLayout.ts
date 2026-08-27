import { FileHelper, smtpShape, z } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

const legacyStoreJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'startos/store.json' },
  z.object({
    nextAuthSecret: z.string(),
    postgresPassword: z.string(),
    meiliMasterKey: z.string(),
    primaryDomain: z.string().optional().catch(undefined),
    registrationDisabled: z.boolean().catch(false),
    smtp: smtpShape,
  }),
)

async function copyDirectoryContents(
  sub: Awaited<ReturnType<typeof sdk.SubContainer.eager>>,
  source: string,
  target: string,
) {
  const exists = await sub.exec(['test', '-d', source])
  if (exists.exitCode !== 0) return
  await sub.execFail(['mkdir', '-p', target])
  await sub.execFail(['cp', '-a', `${source}/.`, `${target}/`])
}

export async function migrateLegacyLayout(
  effects: Parameters<typeof storeJson.write>[0],
) {
  const legacyStore = await legacyStoreJson.read((value) => value).once()
  if (!legacyStore) return

  const mounts = sdk.Mounts.of()
    .mountVolume({
      volumeId: 'main',
      subpath: null,
      mountpoint: '/migration/main',
      readonly: false,
    })
    .mountVolume({
      volumeId: 'db',
      subpath: null,
      mountpoint: '/migration/db',
      readonly: false,
    })
    .mountVolume({
      volumeId: 'search',
      subpath: null,
      mountpoint: '/migration/search',
      readonly: false,
    })

  await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'postgres' },
    mounts,
    'legacy-layout-migration',
    async (sub) => {
      await copyDirectoryContents(
        sub,
        '/migration/main/linkwarden-data',
        '/migration/main',
      )
      await copyDirectoryContents(
        sub,
        '/migration/main/postgres-data',
        '/migration/db/data',
      )
      await copyDirectoryContents(
        sub,
        '/migration/main/meili-data',
        '/migration/search',
      )
    },
  )

  await storeJson.write(effects, {
    pgPassword: legacyStore.postgresPassword,
    nextAuthSecret: legacyStore.nextAuthSecret,
    meiliMasterKey: legacyStore.meiliMasterKey,
    primaryUrl: legacyStore.primaryDomain ?? '',
    disableRegistration: legacyStore.registrationDisabled,
    postgresUser: 'postgres',
    postgresDb: 'postgres',
    smtp: legacyStore.smtp,
  })
}
