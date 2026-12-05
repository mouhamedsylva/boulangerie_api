import { MigrationInterface, QueryRunner } from 'typeorm'

// Sommes versées par le propriétaire dans la caisse : un total par jour
export class Versements1796410000000 implements MigrationInterface {
  name = 'Versements1796410000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `versements` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, " +
        '`montant` int NOT NULL, `extra` json NULL, UNIQUE INDEX `IDX_versements_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `versements`')
  }
}
