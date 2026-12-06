import { MigrationInterface, QueryRunner } from 'typeorm'

// Décharges : sommes remises au propriétaire pour une période, avec date et signature
export class Decharges1796420000000 implements MigrationInterface {
  name = 'Decharges1796420000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `decharges` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `numero` varchar(30) NOT NULL, " +
        '`debut` date NOT NULL, `fin` date NOT NULL, `date` date NOT NULL, `total` int NOT NULL, `montant` int NOT NULL, ' +
        '`reste` int NULL, `signature` longtext NULL, `extra` json NULL, INDEX `IDX_decharges_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `decharges`')
  }
}
