import { MigrationInterface, QueryRunner } from 'typeorm'

// Paiements reçus par Wave : un total par jour
export class Wave1796405000000 implements MigrationInterface {
  name = 'Wave1796405000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `wave` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, " +
        '`montant` int NOT NULL, `extra` json NULL, UNIQUE INDEX `IDX_wave_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `wave`')
  }
}
