-- 0009_seed_taxonomies.sql
-- Idempotent starter skills & interests catalog for PESCE Mandya

insert into public.skills_catalog (slug, name, category)
values
  -- Languages & Fundamentals
  ('c', 'C', 'Languages'),
  ('cpp', 'C++', 'Languages'),
  ('java', 'Java', 'Languages'),
  ('python', 'Python', 'Languages'),
  ('typescript', 'TypeScript', 'Languages'),
  ('javascript', 'JavaScript', 'Languages'),
  ('go', 'Go', 'Languages'),
  ('rust', 'Rust', 'Languages'),
  ('sql', 'SQL', 'Languages'),

  -- CP & Algorithms
  ('dsa', 'Data Structures & Algorithms', 'CP & Algorithms'),
  ('competitive-programming', 'Competitive Programming', 'CP & Algorithms'),
  ('system-design', 'System Design', 'CP & Algorithms'),

  -- Web & Mobile
  ('react', 'React', 'Web & Mobile'),
  ('nextjs', 'Next.js', 'Web & Mobile'),
  ('nodejs', 'Node.js', 'Web & Mobile'),
  ('tailwindcss', 'Tailwind CSS', 'Web & Mobile'),
  ('flutter', 'Flutter', 'Web & Mobile'),
  ('react-native', 'React Native', 'Web & Mobile'),
  ('fastapi', 'FastAPI', 'Web & Mobile'),
  ('spring-boot', 'Spring Boot', 'Web & Mobile'),

  -- Databases & Cloud / DevOps
  ('postgresql', 'PostgreSQL', 'Cloud & Data'),
  ('supabase', 'Supabase', 'Cloud & Data'),
  ('mongodb', 'MongoDB', 'Cloud & Data'),
  ('docker', 'Docker', 'Cloud & Data'),
  ('git', 'Git & GitHub', 'Cloud & Data'),
  ('linux', 'Linux', 'Cloud & Data'),
  ('aws', 'AWS / Cloud', 'Cloud & Data'),

  -- AI, ML & Data Science
  ('machine-learning', 'Machine Learning', 'AI & Data Science'),
  ('deep-learning', 'Deep Learning', 'AI & Data Science'),
  ('pytorch', 'PyTorch', 'AI & Data Science'),
  ('computer-vision', 'Computer Vision', 'AI & Data Science'),
  ('nlp', 'NLP & LLMs', 'AI & Data Science'),
  ('data-analytics', 'Data Analytics', 'AI & Data Science'),

  -- Electronics, Embedded, VLSI & Robotics
  ('embedded-c', 'Embedded C', 'Hardware & VLSI'),
  ('arduino-esp32', 'Arduino / ESP32', 'Hardware & VLSI'),
  ('raspberry-pi', 'Raspberry Pi', 'Hardware & VLSI'),
  ('verilog', 'Verilog / SystemVerilog', 'Hardware & VLSI'),
  ('vlsi-design', 'VLSI Design', 'Hardware & VLSI'),
  ('pcb-design', 'PCB Design (KiCad)', 'Hardware & VLSI'),
  ('ros2', 'ROS 2 & Robotics', 'Hardware & VLSI'),

  -- Mechanical, Civil & Design
  ('solidworks', 'SolidWorks / CAD', 'Core Engineering'),
  ('autocad', 'AutoCAD', 'Core Engineering'),
  ('ansys', 'ANSYS Simulation', 'Core Engineering'),
  ('matlab', 'MATLAB & Simulink', 'Core Engineering'),
  ('figma', 'UI/UX & Figma', 'Design & Product'),
  ('technical-writing', 'Technical Writing & Pitching', 'Design & Product')
on conflict (slug) do nothing;

insert into public.interests_catalog (slug, name)
values
  ('hackathons', 'Hackathons'),
  ('competitive-programming', 'Competitive Programming'),
  ('open-source', 'Open Source'),
  ('full-stack-web', 'Full-Stack Web Dev'),
  ('mobile-apps', 'Mobile App Development'),
  ('ai-ml-research', 'AI & Machine Learning'),
  ('robotics-iot', 'Robotics & IoT'),
  ('vlsi-embedded', 'VLSI & Embedded Systems'),
  ('placements-prep', 'Placements & Interview Prep'),
  ('gate-higher-studies', 'GATE & Higher Studies'),
  ('cloud-devops', 'Cloud & DevOps'),
  ('cybersecurity', 'Cybersecurity & CTFs'),
  ('ui-ux-product', 'UI/UX & Product Design'),
  ('core-engineering', 'Core Engineering Projects'),
  ('startup-building', 'Startups & Entrepreneurship'),
  ('study-groups', 'Semester Study Groups')
on conflict (slug) do nothing;
