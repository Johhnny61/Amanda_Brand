import bcrypt from "bcrypt";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function initializeDefaultAdmin() {
  try {
    // Check if admin user already exists
    const existingAdmin = await db.select().from(users).where(eq(users.username, 'admin'));
    
    if (existingAdmin.length > 0) {
      console.log('✓ Default admin user already exists');
      return;
    }

    // Hash the default password
    const hashedPassword = await bcrypt.hash('admin2025', 10);

    // Create default admin user
    await db.insert(users).values({
      username: 'admin',
      password: hashedPassword,
      role: 'admin'
    });

    console.log('✓ Default admin user created successfully:');
    console.log('  Username: admin');
    console.log('  Password: admin2025');
    console.log('  ⚠️  Please change the password after first login!');
  } catch (error) {
    console.error('✗ Error initializing admin user:', error);
  }
}

// Allow running as standalone script
if (import.meta.url === `file://${process.argv[1]}`) {
  initializeDefaultAdmin().then(() => process.exit(0));
}
