import { MigrationInterface, QueryRunner } from "typeorm";

export class Initial1796378237504 implements MigrationInterface {
    name = 'Initial1796378237504'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`parametres\` (\`id\` tinyint NOT NULL, \`nomBoulangerie\` varchar(120) NOT NULL DEFAULT 'Ma Boulangerie', \`adresse\` varchar(255) NULL, \`telephone\` varchar(60) NULL, \`pinHash\` varchar(128) NULL, \`extra\` json NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`produits\` (\`id\` varchar(40) NOT NULL, \`rang\` int NOT NULL DEFAULT '0', \`nom\` varchar(120) NOT NULL, \`prix\` int NOT NULL DEFAULT '0', \`actif\` tinyint NOT NULL DEFAULT 1, \`categorie\` varchar(40) NULL, \`image\` longtext NULL, \`extra\` json NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`saisies\` (\`date\` date NOT NULL, \`produitId\` varchar(40) NOT NULL, \`fabrique\` int NULL, \`vendu\` int NULL, \`prixVente\` int NULL, \`extra\` json NULL, PRIMARY KEY (\`date\`, \`produitId\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`depenses\` (\`id\` varchar(40) NOT NULL, \`rang\` int NOT NULL DEFAULT '0', \`date\` date NOT NULL, \`article\` varchar(160) NOT NULL, \`quantite\` varchar(80) NULL, \`montant\` int NOT NULL DEFAULT '0', \`extra\` json NULL, INDEX \`IDX_20237b9c3cd78209e18ec31fef\` (\`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`abonnements\` (\`id\` varchar(40) NOT NULL, \`rang\` int NOT NULL DEFAULT '0', \`nom\` varchar(160) NOT NULL, \`montant\` int NOT NULL DEFAULT '0', \`duree\` int NOT NULL DEFAULT '1', \`unite\` varchar(20) NOT NULL DEFAULT 'mois', \`debut\` date NOT NULL, \`fin\` date NOT NULL, \`renouvellements\` int NOT NULL DEFAULT '0', \`archive\` tinyint NOT NULL DEFAULT 0, \`extra\` json NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`livraisons\` (\`id\` varchar(40) NOT NULL, \`rang\` int NOT NULL DEFAULT '0', \`numero\` varchar(40) NOT NULL, \`date\` date NOT NULL, \`heure\` varchar(10) NULL, \`client\` varchar(160) NOT NULL, \`telephone\` varchar(60) NULL, \`lieu\` varchar(255) NULL, \`livreur\` varchar(120) NULL, \`note\` text NULL, \`statut\` enum ('a-livrer', 'livree', 'annulee') NOT NULL DEFAULT 'a-livrer', \`paye\` tinyint NOT NULL DEFAULT 0, \`historique\` json NULL, \`extra\` json NULL, INDEX \`IDX_9ebca0b0a18e192daf40205e5c\` (\`date\`), UNIQUE INDEX \`IDX_ec7fd3dc1a2965252f33b1f26f\` (\`numero\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`livraison_lignes\` (\`idLigne\` int NOT NULL AUTO_INCREMENT, \`rang\` int NOT NULL DEFAULT '0', \`produitId\` varchar(40) NOT NULL, \`nom\` varchar(120) NOT NULL, \`quantite\` int NOT NULL DEFAULT '0', \`prix\` int NOT NULL DEFAULT '0', \`extra\` json NULL, \`livraisonId\` varchar(40) NOT NULL, PRIMARY KEY (\`idLigne\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`ventes\` (\`id\` varchar(40) NOT NULL, \`rang\` int NOT NULL DEFAULT '0', \`numero\` varchar(40) NOT NULL, \`date\` date NOT NULL, \`le\` varchar(32) NOT NULL, \`total\` int NOT NULL DEFAULT '0', \`mode\` enum ('especes', 'wave', 'orange-money') NOT NULL DEFAULT 'especes', \`recu\` int NULL, \`annule\` tinyint NOT NULL DEFAULT 0, \`extra\` json NULL, INDEX \`IDX_5edca5511d167af769575467e2\` (\`date\`), UNIQUE INDEX \`IDX_4f57253a1866293fc8d9025492\` (\`numero\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`vente_lignes\` (\`idLigne\` int NOT NULL AUTO_INCREMENT, \`rang\` int NOT NULL DEFAULT '0', \`produitId\` varchar(40) NOT NULL, \`nom\` varchar(120) NOT NULL, \`quantite\` int NOT NULL DEFAULT '0', \`prix\` int NOT NULL DEFAULT '0', \`extra\` json NULL, \`venteId\` varchar(40) NOT NULL, PRIMARY KEY (\`idLigne\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`comptages\` (\`id\` varchar(40) NOT NULL, \`rang\` int NOT NULL DEFAULT '0', \`date\` date NOT NULL, \`le\` varchar(32) NOT NULL, \`montant\` int NOT NULL DEFAULT '0', \`note\` varchar(160) NULL, \`extra\` json NULL, INDEX \`IDX_6d5512948211206eabec5b3c1a\` (\`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`livraison_lignes\` ADD CONSTRAINT \`FK_67b1d994f731672686b16de59c8\` FOREIGN KEY (\`livraisonId\`) REFERENCES \`livraisons\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`vente_lignes\` ADD CONSTRAINT \`FK_cb2140ff281a2c478915ea15c13\` FOREIGN KEY (\`venteId\`) REFERENCES \`ventes\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`vente_lignes\` DROP FOREIGN KEY \`FK_cb2140ff281a2c478915ea15c13\``);
        await queryRunner.query(`ALTER TABLE \`livraison_lignes\` DROP FOREIGN KEY \`FK_67b1d994f731672686b16de59c8\``);
        await queryRunner.query(`DROP INDEX \`IDX_6d5512948211206eabec5b3c1a\` ON \`comptages\``);
        await queryRunner.query(`DROP TABLE \`comptages\``);
        await queryRunner.query(`DROP TABLE \`vente_lignes\``);
        await queryRunner.query(`DROP INDEX \`IDX_4f57253a1866293fc8d9025492\` ON \`ventes\``);
        await queryRunner.query(`DROP INDEX \`IDX_5edca5511d167af769575467e2\` ON \`ventes\``);
        await queryRunner.query(`DROP TABLE \`ventes\``);
        await queryRunner.query(`DROP TABLE \`livraison_lignes\``);
        await queryRunner.query(`DROP INDEX \`IDX_ec7fd3dc1a2965252f33b1f26f\` ON \`livraisons\``);
        await queryRunner.query(`DROP INDEX \`IDX_9ebca0b0a18e192daf40205e5c\` ON \`livraisons\``);
        await queryRunner.query(`DROP TABLE \`livraisons\``);
        await queryRunner.query(`DROP TABLE \`abonnements\``);
        await queryRunner.query(`DROP INDEX \`IDX_20237b9c3cd78209e18ec31fef\` ON \`depenses\``);
        await queryRunner.query(`DROP TABLE \`depenses\``);
        await queryRunner.query(`DROP TABLE \`saisies\``);
        await queryRunner.query(`DROP TABLE \`produits\``);
        await queryRunner.query(`DROP TABLE \`parametres\``);
    }

}
