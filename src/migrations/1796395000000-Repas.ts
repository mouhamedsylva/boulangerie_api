import { MigrationInterface, QueryRunner } from 'typeorm'

// Repas du personnel (petit-déjeuner, déjeuner) par jour
export class Repas1796395000000 implements MigrationInterface {
  name = 'Repas1796395000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `repas` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, " +
        '`petitDejeuner` int NULL, `dejeuner` int NULL, `extra` json NULL, UNIQUE INDEX `IDX_repas_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `repas`')
  }
}
