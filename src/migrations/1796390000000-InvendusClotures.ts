import { MigrationInterface, QueryRunner } from 'typeorm'

// Invendus et pertes (par jour et par produit) + clôtures de journée
export class InvendusClotures1796390000000 implements MigrationInterface {
  name = 'InvendusClotures1796390000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "CREATE TABLE `invendus` (`id` varchar(90) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, `produitId` varchar(40) NOT NULL, " +
        "`jete` int NOT NULL DEFAULT '0', `donne` int NOT NULL DEFAULT '0', `revendu` int NOT NULL DEFAULT '0', `transforme` int NOT NULL DEFAULT '0', " +
        '`prixRevente` int NULL, `extra` json NULL, INDEX `IDX_invendus_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
    await queryRunner.query(
      "CREATE TABLE `clotures` (`id` varchar(40) NOT NULL, `rang` int NOT NULL DEFAULT '0', `date` date NOT NULL, `le` varchar(32) NOT NULL, " +
        '`recap` json NULL, `note` varchar(255) NULL, `extra` json NULL, UNIQUE INDEX `IDX_clotures_date` (`date`), PRIMARY KEY (`id`)) ENGINE=InnoDB',
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `clotures`')
    await queryRunner.query('DROP TABLE `invendus`')
  }
}
