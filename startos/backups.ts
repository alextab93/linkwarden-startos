import { mountBackupTarget } from '@start9labs/start-sdk/lib/backup/Backups'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'

const postgresDatabase = 'postgres'
const postgresUser = 'postgres'
const postgresMountpoint = '/var/lib/postgresql'
const postgresDataPath = `${postgresMountpoint}/data`
const postgresDumpPath = `/backup-target/${postgresDatabase}-db.dump`
const temporaryDumpPath = `/tmp/${postgresDatabase}-db.dump`

async function startPostgres(
  sub: Awaited<ReturnType<typeof sdk.SubContainer.eager>>,
) {
  await sub.exec(['rm', '-f', `${postgresDataPath}/postmaster.pid`], {
    user: postgresUser,
  })
  await sub.execFail(['mkdir', '-p', '/var/run/postgresql'], { user: 'root' })
  await sub.execFail(['chown', 'postgres:postgres', '/var/run/postgresql'], {
    user: 'root',
  })
  await sub.execFail(
    ['pg_ctl', 'start', '-D', postgresDataPath, '-o', '-c listen_addresses='],
    { user: postgresUser },
  )

  for (let elapsed = 0; elapsed < 60_000; elapsed += 1000) {
    const { exitCode } = await sub.exec(['pg_isready', '-U', postgresUser], {
      user: postgresUser,
    })
    if (exitCode === 0) return
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }

  throw new Error(i18n('PostgreSQL failed to become ready within 60 seconds'))
}

export const { createBackup, restoreInit } = sdk.setupBackups(async () => {
  const backups = sdk.Backups.withPgDump({
    imageId: 'postgres',
    dbVolume: 'db',
    mountpoint: postgresMountpoint,
    pgdataPath: '/data',
    database: postgresDatabase,
    user: postgresUser,
    password: async () => {
      const password = await storeJson.read((store) => store.pgPassword).once()
      if (!password) throw new Error(i18n('No pgPassword found in store.json'))
      return password
    },
  })
    .addVolume('main')
    .addVolume('search')

  return backups.setPostRestore(async (effects) => {
    const password = await storeJson.read((store) => store.pgPassword).once()
    if (!password) throw new Error(i18n('No pgPassword found in store.json'))

    await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'postgres' },
      sdk.Mounts.of().mountVolume({
        volumeId: 'db',
        mountpoint: postgresMountpoint,
        readonly: false,
        subpath: null,
      }),
      'pg-restore',
      async (sub) => {
        await mountBackupTarget(sub.rootfs)
        await sub.execFail(['cp', postgresDumpPath, temporaryDumpPath], {
          user: 'root',
        })
        await sub.execFail(['chown', 'postgres:postgres', temporaryDumpPath], {
          user: 'root',
        })
        await sub.execFail(
          ['chown', '-R', 'postgres:postgres', postgresMountpoint],
          { user: 'root' },
        )
        await sub.execFail(
          ['initdb', '-D', postgresDataPath, '-U', postgresUser],
          { user: postgresUser },
        )
        await startPostgres(sub)

        const database = await sub.exec(
          [
            'psql',
            '-U',
            postgresUser,
            '-tAc',
            `SELECT 1 FROM pg_database WHERE datname = '${postgresDatabase}'`,
          ],
          { user: postgresUser },
        )
        if (database.exitCode !== 0) database.throw()

        if (database.stdout.toString().trim() !== '1') {
          await sub.execFail(
            ['createdb', '-U', postgresUser, postgresDatabase],
            { user: postgresUser },
          )
        }

        await sub.execFail(
          [
            'pg_restore',
            '-U',
            postgresUser,
            '-d',
            postgresDatabase,
            '--no-owner',
            '--no-privileges',
            temporaryDumpPath,
          ],
          { user: postgresUser },
          null,
        )
        await sub.execFail(
          [
            'psql',
            '-U',
            postgresUser,
            '-d',
            postgresDatabase,
            '-c',
            `ALTER USER ${postgresUser} WITH PASSWORD '${password}'`,
          ],
          { user: postgresUser },
        )
        await sub.execFail(['pg_ctl', 'stop', '-D', postgresDataPath, '-w'], {
          user: postgresUser,
        })
      },
    )
  })
})
