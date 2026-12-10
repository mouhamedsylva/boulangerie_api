import { MigrationInterface, QueryRunner } from 'typeorm'

// Stock des matières premières : achats, inventaires (comptages) et pertes
export class MouvementsStock1796450000000 implements MigrationInterface {
  name = 'MouvementsStock1796450000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `mouvements_stock` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, " +
        "`matiereId` varchar(40) NOT NULL, `type` varchar(20) NOT NULL, `quantite` decimal(14,3) NOT NULL, `prix` decimal(14,2) NULL, " +
        '`extra` json NULL, INDEX `IDX_mouvements_stock_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `mouvements_stock`')
  }
}
