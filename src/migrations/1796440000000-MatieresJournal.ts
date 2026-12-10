import { MigrationInterface, QueryRunner } from 'typeorm'

// Matières premières (coût de revient des produits) et journal des modifications
export class MatieresJournal1796440000000 implements MigrationInterface {
  name = 'MatieresJournal1796440000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `matieres` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `nom` varchar(120) NOT NULL, " +
        "`unite` varchar(20) NOT NULL, `prix` decimal(14,2) NOT NULL DEFAULT '0.00', `extra` json NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB",
    )
    await queryRunner.query(
      "CREATE TABLE `journal` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, `le` varchar(30) NOT NULL, " +
        '`action` varchar(40) NOT NULL, `details` json NULL, `extra` json NULL, INDEX `IDX_journal_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `journal`')
    await queryRunner.query('DROP TABLE `matieres`')
  }
}
