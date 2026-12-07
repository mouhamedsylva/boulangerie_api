import { MigrationInterface, QueryRunner } from 'typeorm'

// Sacs de pains invendus (50 kg) vendus : une ligne par jour, nombre de sacs et prix d'un sac.
// Suivi à part : n'entre ni dans les ventes ni dans la caisse.
export class SacsInvendus1796430000000 implements MigrationInterface {
  name = 'SacsInvendus1796430000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `sacs_invendus` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, " +
        "`sacs` int NOT NULL DEFAULT '0', `prix` int NOT NULL DEFAULT '0', `extra` json NULL, " +
        'UNIQUE INDEX `IDX_sacs_invendus_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `sacs_invendus`')
  }
}
