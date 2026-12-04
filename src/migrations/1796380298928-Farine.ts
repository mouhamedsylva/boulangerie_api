import { MigrationInterface, QueryRunner } from "typeorm";

export class Farine1796380298928 implements MigrationInterface {
    name = 'Farine1796380298928'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`farine\` (\`id\` varchar(40) NOT NULL, \`rang\` int NOT NULL DEFAULT '0', \`date\` date NOT NULL, \`kg\` decimal(8,2) NOT NULL DEFAULT '0.00', \`extra\` json NULL, UNIQUE INDEX \`IDX_49f99d1575e88d44767c9c352a\` (\`date\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_49f99d1575e88d44767c9c352a\` ON \`farine\``);
        await queryRunner.query(`DROP TABLE \`farine\``);
    }

}
