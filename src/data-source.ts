// Source de données pour la CLI TypeORM (npm run migration:run)
import { DataSource } from 'typeorm'
import { optionsBase } from './config'

export default new DataSource(optionsBase())
