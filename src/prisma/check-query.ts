import { db } from './db.js';

async function main() {
  console.log('Testing Prisma 8 ORM query...');

  try {
    await db.connect();

    const installations = await db.orm.public.GitHubInstallation.all();

    console.log('Database query successful!');
    console.log('Installation records:', installations.length);
  } catch (error) {
    console.error('Database query failed:', error);
    process.exitCode = 1;
  } finally {
    await db.close();
  }
}

await main();