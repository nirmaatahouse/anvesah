import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding ANVESAH database...");

  // ─── FEATURE FLAGS ──────────────────────────────────────────────────────────
  const flagsData = [
    { key: "GLOBAL_AI_ENABLED", description: "Master AI kill switch", enabled: true },
    { key: "CONSUMER_AI_ENABLED", description: "AI for consumer platform", enabled: true },
    { key: "WHITELABEL_AI_ENABLED", description: "AI for white-label tenants", enabled: true },
    { key: "AI_ASSISTANT", description: "AI chat assistant", enabled: true },
    { key: "AI_ITINERARY", description: "AI itinerary generation", enabled: true },
    { key: "AI_REVIEW_SUMMARY", description: "AI review summaries", enabled: true },
    { key: "AI_MATCHING", description: "AI matching explanations", enabled: true },
    { key: "AI_TRIP_COMPARISON", description: "AI trip comparison", enabled: true },
    { key: "TRIP_BOOST", description: "Featured trip boosts", enabled: true },
    { key: "WHITE_LABEL", description: "White-label platform", enabled: true },
    { key: "CUSTOM_DOMAIN", description: "Custom domain support", enabled: true },
    { key: "ADVANCED_MATCHING", description: "Advanced matching algorithm", enabled: true },
    { key: "GROUP_EXPENSES", description: "Group expense tracking", enabled: true },
  ];

  for (const flag of flagsData) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: {},
      create: flag,
    });
  }
  console.log("✓ Feature flags seeded");

  // ─── SUPER ADMIN ────────────────────────────────────────────────────────────
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@anvesah.dev";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin@123456";
  const adminName = process.env.SEED_ADMIN_NAME ?? "ANVESAH Admin";

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      username: "superadmin",
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });
  console.log(`✓ Super admin: ${adminEmail}`);

  // ─── TENANT: ABC TRAVELS ─────────────────────────────────────────────────
  const abcTenant = await prisma.tenant.upsert({
    where: { slug: "abc-travels" },
    update: {},
    create: {
      name: "ABC Travels",
      slug: "abc-travels",
      type: "WHITE_LABEL",
      status: "ACTIVE",
      primaryColor: "#1a56db",
      secondaryColor: "#e3a008",
      description: "Premium travel experiences across India and beyond. Curated packages for every type of traveler.",
      contactEmail: "hello@abctravels.in",
      supportEmail: "support@abctravels.in",
      subscriptionPlan: "BUSINESS",
      subscriptionStatus: "ACTIVE",
      aiEnabled: true,
      aiAssistantEnabled: true,
    },
  });

  // ─── TENANT ADMIN ────────────────────────────────────────────────────────
  const tenantAdmin = await prisma.user.upsert({
    where: { email: "admin@abctravels.in" },
    update: {},
    create: {
      email: "admin@abctravels.in",
      name: "Rajesh Kumar",
      username: "rajesh_abc",
      passwordHash: await bcrypt.hash("TenantAdmin@123", 12),
      role: "USER",
      isActive: true,
    },
  });

  await prisma.userTenantMembership.upsert({
    where: { userId_tenantId: { userId: tenantAdmin.id, tenantId: abcTenant.id } },
    update: {},
    create: {
      userId: tenantAdmin.id,
      tenantId: abcTenant.id,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });
  console.log("✓ ABC Travels tenant + admin created");

  // ─── CONSUMER TRAVELERS ──────────────────────────────────────────────────
  const travelers = [
    { name: "Priya Sharma", email: "priya@example.com", location: "Mumbai", interests: ["Hiking", "Food", "Photography"], styles: ["Adventure", "Cultural"] },
    { name: "Arjun Singh", email: "arjun@example.com", location: "Delhi", interests: ["Trekking", "Camping", "Wildlife"], styles: ["Adventure", "Nature"] },
    { name: "Divya Nair", email: "divya@example.com", location: "Bangalore", interests: ["Beach", "Food", "Shopping"], styles: ["Relaxed", "Cultural"] },
    { name: "Karan Mehta", email: "karan@example.com", location: "Pune", interests: ["Photography", "Trekking", "Rafting"], styles: ["Adventure", "Photography"] },
    { name: "Sneha Patel", email: "sneha@example.com", location: "Ahmedabad", interests: ["Culture", "Food", "Museums"], styles: ["Cultural", "Relaxed"] },
    { name: "Amit Verma", email: "amit@example.com", location: "Hyderabad", interests: ["Hiking", "Cycling", "Surfing"], styles: ["Adventure", "Nature"] },
    { name: "Riya Joshi", email: "riya@example.com", location: "Jaipur", interests: ["Photography", "Culture", "Food"], styles: ["Cultural", "Photography"] },
    { name: "Vikram Das", email: "vikram@example.com", location: "Chennai", interests: ["Camping", "Trekking", "Wildlife"], styles: ["Adventure", "Backpacking"] },
    { name: "Ananya Roy", email: "ananya@example.com", location: "Kolkata", interests: ["Literature", "Food", "Culture"], styles: ["Cultural", "Relaxed"] },
    { name: "Rohan Gupta", email: "rohan@example.com", location: "Noida", interests: ["Trekking", "Photography", "Camping"], styles: ["Adventure", "Photography"] },
  ];

  const createdTravelers: { id: string }[] = [];

  for (const t of travelers) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        email: t.email,
        name: t.name,
        username: t.email.split("@")[0].replace(/[^a-z0-9]/g, "_"),
        passwordHash: await bcrypt.hash("Traveler@123", 12),
        role: "USER",
        isActive: true,
        location: t.location,
        interests: t.interests,
        travelStyles: t.styles,
        budgetMin: 15000,
        budgetMax: 60000,
        tripsCompleted: Math.floor(Math.random() * 8),
        averageRating: (3.5 + Math.random() * 1.5).toFixed(1) as unknown as number,
        reviewCount: Math.floor(Math.random() * 15),
      },
    });
    createdTravelers.push({ id: user.id });
  }
  console.log(`✓ ${travelers.length} consumer travelers created`);

  // ─── CONSUMER TRIPS ───────────────────────────────────────────────────────
  const trips = [
    {
      title: "Vietnam Explorer",
      destination: "Vietnam",
      description: "An incredible 7-day journey through Vietnam's most iconic destinations — from Hanoi's Old Quarter to Ha Long Bay's limestone karsts, Hoi An's lantern-lit streets, and Ho Chi Minh City's energy. Perfect for food lovers, photographers, and culture enthusiasts.",
      travelStyles: ["Adventure", "Food", "Cultural"],
      activities: ["Hiking", "Food", "Photography"],
      startDate: new Date("2025-12-12"),
      endDate: new Date("2025-12-18"),
      duration: 7,
      priceMin: 45000,
      priceMax: 55000,
      capacity: 5,
      currentParticipants: 2,
    },
    {
      title: "Ladakh High Altitude Adventure",
      destination: "Ladakh",
      description: "Explore the breathtaking landscapes of Ladakh — from the turquoise Pangong Lake to the magnetic hill, ancient monasteries, and high mountain passes. A bucket-list trip for adventure seekers.",
      travelStyles: ["Adventure", "Nature", "Photography"],
      activities: ["Trekking", "Camping", "Photography"],
      startDate: new Date("2025-08-15"),
      endDate: new Date("2025-08-23"),
      duration: 9,
      priceMin: 30000,
      priceMax: 40000,
      capacity: 6,
      currentParticipants: 3,
    },
    {
      title: "Rajasthan Royal Heritage",
      destination: "Rajasthan",
      description: "A royal journey through the desert state — Jaipur's palaces, Udaipur's lakes, Jodhpur's blue city, and Jaisalmer's golden fort. Experience the culture, food, and architecture of India's most colorful state.",
      travelStyles: ["Cultural", "Photography", "Relaxed"],
      activities: ["Culture", "Food", "Photography"],
      startDate: new Date("2025-11-05"),
      endDate: new Date("2025-11-12"),
      duration: 8,
      priceMin: 25000,
      priceMax: 35000,
      capacity: 8,
      currentParticipants: 4,
    },
    {
      title: "Meghalaya Waterfall Trek",
      destination: "Meghalaya",
      description: "Discover the 'Abode of Clouds' — trek to the living root bridges, swim in crystal-clear rivers, visit the cleanest village in Asia, and explore Dawki's transparent waters. A hidden gem for nature lovers.",
      travelStyles: ["Adventure", "Nature", "Backpacking"],
      activities: ["Trekking", "Camping", "Wildlife"],
      startDate: new Date("2025-10-01"),
      endDate: new Date("2025-10-07"),
      duration: 7,
      priceMin: 18000,
      priceMax: 25000,
      capacity: 4,
      currentParticipants: 1,
    },
    {
      title: "Bali Island Escape",
      destination: "Bali, Indonesia",
      description: "Experience the magic of Bali — rice terraces, temple ceremonies, surf lessons, cooking classes, and stunning sunsets in Seminyak. A perfect blend of culture, adventure, and relaxation.",
      travelStyles: ["Relaxed", "Cultural", "Adventure"],
      activities: ["Beach", "Food", "Surfing"],
      startDate: new Date("2025-09-20"),
      endDate: new Date("2025-09-26"),
      duration: 7,
      priceMin: 40000,
      priceMax: 55000,
      capacity: 6,
      currentParticipants: 2,
    },
    {
      title: "Spiti Valley Expedition",
      destination: "Spiti Valley, Himachal Pradesh",
      description: "One of the last trans-Himalayan regions accessible by road. Visit ancient monasteries, star gaze at altitudes above 4,000m, and experience the raw beauty of the cold desert. For seasoned trekkers only.",
      travelStyles: ["Adventure", "Photography", "Backpacking"],
      activities: ["Trekking", "Photography", "Camping"],
      startDate: new Date("2025-07-10"),
      endDate: new Date("2025-07-19"),
      duration: 10,
      priceMin: 22000,
      priceMax: 30000,
      capacity: 5,
      currentParticipants: 0,
    },
  ];

  for (let i = 0; i < trips.length; i++) {
    const trip = trips[i];
    const organizer = createdTravelers[i % createdTravelers.length];
    const slug = trip.title.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-");

    const existing = await prisma.trip.findFirst({ where: { slug, tenantId: null } });
    if (!existing) {
      await prisma.trip.create({
        data: {
          title: trip.title,
          slug,
          destination: trip.destination,
          description: trip.description,
          type: "TRIP",
          status: "PUBLISHED",
          tenantId: null,
          createdById: organizer.id,
          startDate: trip.startDate,
          endDate: trip.endDate,
          duration: trip.duration,
          priceMin: trip.priceMin,
          priceMax: trip.priceMax,
          currency: "INR",
          capacity: trip.capacity,
          currentParticipants: trip.currentParticipants,
          travelStyles: trip.travelStyles,
          activities: trip.activities,
          publishedAt: new Date(),
          averageRating: (3.8 + Math.random() * 1.2).toFixed(1) as unknown as number,
          reviewCount: Math.floor(Math.random() * 20),
        },
      });
    }
  }
  console.log(`✓ ${trips.length} consumer trips created`);

  // ─── ABC TRAVELS PACKAGES ─────────────────────────────────────────────────
  const packages = [
    {
      title: "Kashmir Explorer",
      destination: "Kashmir",
      description: "Experience heaven on Earth — Dal Lake, Gulmarg's meadows, Pahalgam's valley, and Sonamarg's glaciers. 5 nights 6 days inclusive package from Srinagar.",
      duration: 6,
      priceMin: 34999,
      priceMax: 39999,
      includes: ["Hotel accommodation", "All meals", "Transport", "Sightseeing", "Guide"],
      travelStyles: ["Nature", "Relaxed", "Photography"],
      activities: ["Sightseeing", "Photography", "Shikara ride"],
    },
    {
      title: "Kerala Backwaters & Hills",
      destination: "Kerala",
      description: "God's Own Country awaits — houseboat cruise on Kerala backwaters, tea gardens of Munnar, spice plantations, and Kovalam beach. 7 nights 8 days luxury package.",
      duration: 8,
      priceMin: 45000,
      priceMax: 55000,
      includes: ["Luxury hotels + houseboat", "Breakfast & dinner", "AC vehicle", "Entry tickets"],
      travelStyles: ["Relaxed", "Nature", "Cultural"],
      activities: ["Backwater cruise", "Trekking", "Beach"],
    },
    {
      title: "Manali Adventure Package",
      destination: "Manali, Himachal Pradesh",
      description: "Adventure capital of India — Rohtang Pass, Solang Valley, Hadimba Temple, river rafting, and paragliding. 4 nights 5 days action-packed package.",
      duration: 5,
      priceMin: 18999,
      priceMax: 24999,
      includes: ["Hotel", "Breakfast", "Transport from Manali", "Adventure activities"],
      travelStyles: ["Adventure", "Nature"],
      activities: ["Rafting", "Paragliding", "Trekking", "Skiing"],
    },
    {
      title: "Andaman Islands Getaway",
      destination: "Andaman Islands",
      description: "Crystal-clear waters, coral reefs, and pristine beaches. Explore Havelock Island, Radhanagar Beach, Cellular Jail, and enjoy scuba diving and snorkeling. 5 nights 6 days.",
      duration: 6,
      priceMin: 55000,
      priceMax: 70000,
      includes: ["Resort stay", "Meals", "Scuba diving", "Island ferry", "Water sports"],
      travelStyles: ["Relaxed", "Adventure", "Nature"],
      activities: ["Scuba diving", "Snorkeling", "Beach"],
    },
    {
      title: "North East Discovery",
      destination: "Assam & Meghalaya",
      description: "Explore the untouched northeast — Kaziranga rhino sanctuary, Shillong's Scottish charm, Cherrapunji's waterfalls, and Mawlynnong's clean village. 6 nights 7 days.",
      duration: 7,
      priceMin: 30000,
      priceMax: 38000,
      includes: ["Hotels", "Breakfast", "Transport", "Wildlife safari", "Guide"],
      travelStyles: ["Nature", "Wildlife", "Adventure"],
      activities: ["Safari", "Trekking", "Wildlife"],
    },
  ];

  for (const pkg of packages) {
    const slug = pkg.title.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-");

    await prisma.trip.upsert({
      where: { tenantId_slug: { tenantId: abcTenant.id, slug } },
      update: {},
      create: {
        title: pkg.title,
        slug,
        destination: pkg.destination,
        description: pkg.description,
        type: "PACKAGE",
        status: "PUBLISHED",
        tenantId: abcTenant.id,
        createdById: tenantAdmin.id,
        duration: pkg.duration,
        priceMin: pkg.priceMin,
        priceMax: pkg.priceMax,
        currency: "INR",
        capacity: 20,
        currentParticipants: Math.floor(Math.random() * 15),
        travelStyles: pkg.travelStyles,
        activities: pkg.activities,
        includes: pkg.includes,
        publishedAt: new Date(),
        averageRating: (4.2 + Math.random() * 0.7).toFixed(1) as unknown as number,
        reviewCount: Math.floor(Math.random() * 30) + 5,
      },
    });
  }
  console.log(`✓ ${packages.length} ABC Travels packages created`);

  // ─── ABC TRAVELS CUSTOMERS ───────────────────────────────────────────────
  const customers = [
    { name: "Meera Shah", email: "meera@customer.com" },
    { name: "Aditya Bose", email: "aditya@customer.com" },
    { name: "Kavya Reddy", email: "kavya@customer.com" },
    { name: "Nikhil Iyer", email: "nikhil@customer.com" },
    { name: "Tanvi Chandra", email: "tanvi@customer.com" },
  ];

  for (const c of customers) {
    const customer = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: {
        email: c.email,
        name: c.name,
        username: c.email.split("@")[0],
        passwordHash: await bcrypt.hash("Customer@123", 12),
        role: "USER",
        isActive: true,
      },
    });

    await prisma.userTenantMembership.upsert({
      where: { userId_tenantId: { userId: customer.id, tenantId: abcTenant.id } },
      update: {},
      create: {
        userId: customer.id,
        tenantId: abcTenant.id,
        role: "CUSTOMER",
        status: "ACTIVE",
      },
    });
  }
  console.log(`✓ ${customers.length} ABC Travels customers created`);

  console.log("\n✅ Seed complete!\n");
  console.log("Demo accounts:");
  console.log(`  Super Admin: ${adminEmail} / ${adminPassword}`);
  console.log("  Tenant Admin: admin@abctravels.in / TenantAdmin@123");
  console.log("  Consumer: priya@example.com / Traveler@123");
  console.log("  ABC Customer: meera@customer.com / Customer@123");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
