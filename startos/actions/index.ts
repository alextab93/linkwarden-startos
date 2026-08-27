import { sdk } from '../sdk'
import { configureSmtp } from './configureSmtp'
import { setPrimaryUrl } from './setPrimaryUrl'
import { toggleRegistration } from './toggleRegistration'

export const actions = sdk.Actions.of()
  .addAction(setPrimaryUrl)
  .addAction(toggleRegistration)
  .addAction(configureSmtp)
