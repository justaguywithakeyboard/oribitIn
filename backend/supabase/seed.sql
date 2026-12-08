-- seed.sql
-- Realistic PES College of Engineering (PESCE), Mandya demo dataset for local `supabase db reset`.
-- For remote Supabase Free-tier seeding without Docker, run `pnpm --dir frontend seed:demo`.

do $$
declare
  demo_pw text := extensions.crypt('OrbitinDemo@2026', extensions.gen_salt('bf'));
  u1 uuid := '10000000-0000-4000-8000-000000000001'; -- Aarav (4th yr CSE, Mentor, Moderator)
  u2 uuid := '10000000-0000-4000-8000-000000000002'; -- Diya (3rd yr ISE, Mentor)
  u3 uuid := '10000000-0000-4000-8000-000000000003'; -- Rohan (2nd yr CSE, Web Mentor for 1st yrs)
  u4 uuid := '10000000-0000-4000-8000-000000000004'; -- Sneha (1st yr AIML, Beginner Mentee)
  u5 uuid := '10000000-0000-4000-8000-000000000005'; -- Karthik (3rd yr ECE, Hardware/VLSI Mentor)
  u6 uuid := '10000000-0000-4000-8000-000000000006'; -- Ananya (2nd yr RAI, Robotics & ROS2)
  u7 uuid := '10000000-0000-4000-8000-000000000007'; -- Vikram (4th yr ME, CAD/Hardware Mentor)
  u8 uuid := '10000000-0000-4000-8000-000000000008'; -- Meera (MCA 2nd yr, Backend & Cloud Mentor)

  t1 uuid := '20000000-0000-4000-8000-000000000001'; -- SIH Smart Campus Energy Monitor
  t2 uuid := '20000000-0000-4000-8000-000000000002'; -- PESCE ICPC Div-2 Practice Squad
  t3 uuid := '20000000-0000-4000-8000-000000000003'; -- Mandya Transit & Campus Bus PWA
  t4 uuid := '20000000-0000-4000-8000-000000000004'; -- Open Kannada OCR Toolkit

  p1 uuid := '30000000-0000-4000-8000-000000000001';
  p2 uuid := '30000000-0000-4000-8000-000000000002';
  p3 uuid := '30000000-0000-4000-8000-000000000003';
  p4 uuid := '30000000-0000-4000-8000-000000000004';

  mr1 uuid := '40000000-0000-4000-8000-000000000001';
  mr2 uuid := '40000000-0000-4000-8000-000000000002';

  dm1 uuid;
begin
  -- Create auth users (triggers handle_new_user)
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values
    (u1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aarav.cse@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Aarav Gowda"}', now(), now()),
    (u2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'diya.ise@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Diya Kulkarni"}', now(), now()),
    (u3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rohan.cse@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rohan Shetty"}', now(), now()),
    (u4, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sneha.aiml@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sneha Rao"}', now(), now()),
    (u5, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'karthik.ece@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Karthik Nair"}', now(), now()),
    (u6, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.rai@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ananya Hegde"}', now(), now()),
    (u7, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'vikram.me@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Vikram Desai"}', now(), now()),
    (u8, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'meera.mca@orbitin.demo', demo_pw, now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Meera Joshi"}', now(), now())
  on conflict (id) do nothing;

  -- Enrich profiles
  update public.profiles set
    username = 'aarav-gowda',
    headline = 'Final Year CSE · CP Lead & Backend Mentor',
    bio = 'Solving DSA problems, building distributed backends in Go & PostgreSQL, and helping juniors prep for product-based internships.',
    degree_program = 'BE', department = 'CSE', academic_year = 4, semester = 7,
    role = 'moderator', is_mentor = true, mentor_capacity = 4,
    mentor_headline = 'DSA, System Design, Backend APIs, and Internship Prep',
    availability_note = 'Mon/Wed/Sat evenings after 6 PM',
    github_url = 'https://github.com/aarav-pesce',
    linkedin_url = 'https://linkedin.com/in/aarav-pesce',
    achievements = '[{"title":"ICPC Asia West Regionalist","year":"2025"},{"title":"SIH Grand Finalist","year":"2025"}]'::jsonb,
    onboarding_completed = true
  where id = u1;

  update public.profiles set
    username = 'diya-kulkarni',
    headline = '3rd Year ISE · Full-Stack & Open Source',
    bio = 'Shipping Next.js + Supabase apps and contributing to open-source TypeScript tooling. Always down for 24-hour hackathons.',
    degree_program = 'BE', department = 'ISE', academic_year = 3, semester = 5,
    is_mentor = true, mentor_capacity = 3,
    mentor_headline = 'React, Next.js, TypeScript, and Hackathon Prototyping',
    availability_note = 'Weekends & Tue/Thu afternoons',
    github_url = 'https://github.com/diya-pesce',
    achievements = '[{"title":"HackNITK Winner","year":"2026"}]'::jsonb,
    onboarding_completed = true
  where id = u2;

  update public.profiles set
    username = 'rohan-shetty',
    headline = '2nd Year CSE · Web Dev & UI Engineering',
    bio = 'Started building full-stack web apps in Sem 2. Happy to mentor 1st-year students getting started with Git, React, and Tailwind!',
    degree_program = 'BE', department = 'CSE', academic_year = 2, semester = 3,
    is_mentor = true, mentor_capacity = 3,
    mentor_headline = 'Beginner Web Dev, Git/GitHub, and First Hackathon Projects',
    availability_note = 'Daily 7–9 PM',
    onboarding_completed = true
  where id = u3;

  update public.profiles set
    username = 'sneha-rao',
    headline = '1st Year CSE (AI & ML) · Eager to Learn & Build',
    bio = 'New to PESCE Mandya! Looking for seniors to guide me in C++, DSA, and joining my first beginner-friendly hackathon team.',
    degree_program = 'BE', department = 'AIML', academic_year = 1, semester = 1,
    is_mentor = false,
    onboarding_completed = true
  where id = u4;

  update public.profiles set
    username = 'karthik-nair',
    headline = '3rd Year ECE · Embedded Systems, ESP32 & VLSI',
    bio = 'Designing IoT sensor nodes and Verilog modules. Looking for software teammates for hardware+software hackathons.',
    degree_program = 'BE', department = 'ECE', academic_year = 3, semester = 5,
    is_mentor = true, mentor_capacity = 3,
    mentor_headline = 'Embedded C, ESP32, KiCad PCB, and Verilog Fundamentals',
    availability_note = 'Fri evenings & Sundays',
    onboarding_completed = true
  where id = u5;

  update public.profiles set
    username = 'ananya-hegde',
    headline = '2nd Year Robotics & AI · ROS 2 & Computer Vision',
    bio = 'Building autonomous rover perception pipelines with PyTorch & OpenCV.',
    degree_program = 'BE', department = 'RAI', academic_year = 2, semester = 3,
    is_mentor = true, mentor_capacity = 2,
    mentor_headline = 'Python, OpenCV, and Getting Started with Robotics',
    onboarding_completed = true
  where id = u6;

  update public.profiles set
    username = 'vikram-desai',
    headline = '4th Year Mechanical · SolidWorks, ANSYS & SAE Baja',
    bio = 'Chassis & thermal simulation lead. Happy to collaborate on interdisciplinary hardware builds.',
    degree_program = 'BE', department = 'ME', academic_year = 4, semester = 7,
    is_mentor = true, mentor_capacity = 2,
    mentor_headline = 'CAD/SolidWorks, Mechanical Prototyping & Hardware Hackathons',
    onboarding_completed = true
  where id = u7;

  update public.profiles set
    username = 'meera-joshi',
    headline = 'MCA 2nd Year · Cloud, Docker & FastAPI',
    bio = 'Deploying containerized APIs and ML services. Looking to mentor juniors and team up for AI/Cloud hackathons.',
    degree_program = 'MCA', department = 'MCA', academic_year = 2, semester = 3,
    is_mentor = true, mentor_capacity = 3,
    mentor_headline = 'Docker, Linux, FastAPI, and Backend Deployment',
    onboarding_completed = true
  where id = u8;

  -- Assign profile skills (teach / has / learn)
  insert into public.profile_skills (profile_id, skill_id, intent, proficiency)
  select u1, id, 'teach', 5 from public.skills_catalog where slug in ('cpp', 'dsa', 'competitive-programming', 'go', 'postgresql', 'system-design')
  union all
  select u1, id, 'learn', 2 from public.skills_catalog where slug in ('rust', 'docker')
  union all
  select u2, id, 'teach', 5 from public.skills_catalog where slug in ('typescript', 'react', 'nextjs', 'tailwindcss', 'supabase')
  union all
  select u2, id, 'learn', 2 from public.skills_catalog where slug in ('system-design', 'docker')
  union all
  select u3, id, 'teach', 4 from public.skills_catalog where slug in ('javascript', 'react', 'tailwindcss', 'git')
  union all
  select u3, id, 'learn', 2 from public.skills_catalog where slug in ('dsa', 'postgresql', 'nextjs')
  union all
  select u4, id, 'has', 2 from public.skills_catalog where slug in ('c', 'python')
  union all
  select u4, id, 'learn', 1 from public.skills_catalog where slug in ('cpp', 'dsa', 'react', 'nextjs', 'git', 'machine-learning')
  union all
  select u5, id, 'teach', 5 from public.skills_catalog where slug in ('embedded-c', 'arduino-esp32', 'verilog', 'pcb-design')
  union all
  select u5, id, 'learn', 2 from public.skills_catalog where slug in ('nextjs', 'mqtt', 'docker')
  union all
  select u6, id, 'teach', 4 from public.skills_catalog where slug in ('python', 'computer-vision', 'ros2')
  union all
  select u6, id, 'learn', 2 from public.skills_catalog where slug in ('cpp', 'pytorch')
  union all
  select u7, id, 'teach', 5 from public.skills_catalog where slug in ('solidworks', 'ansys', 'autocad')
  union all
  select u8, id, 'teach', 5 from public.skills_catalog where slug in ('python', 'fastapi', 'docker', 'linux', 'postgresql')
  on conflict (profile_id, skill_id, intent) do nothing;

  -- Assign interests
  insert into public.profile_interests (profile_id, interest_id)
  select u1, id from public.interests_catalog where slug in ('competitive-programming', 'placements-prep', 'open-source')
  union all
  select u2, id from public.interests_catalog where slug in ('hackathons', 'full-stack-web', 'open-source')
  union all
  select u3, id from public.interests_catalog where slug in ('hackathons', 'full-stack-web', 'ui-ux-product')
  union all
  select u4, id from public.interests_catalog where slug in ('hackathons', 'full-stack-web', 'ai-ml-research', 'study-groups')
  union all
  select u5, id from public.interests_catalog where slug in ('hackathons', 'robotics-iot', 'vlsi-embedded')
  union all
  select u6, id from public.interests_catalog where slug in ('robotics-iot', 'ai-ml-research', 'hackathons')
  union all
  select u7, id from public.interests_catalog where slug in ('core-engineering', 'robotics-iot', 'hackathons')
  union all
  select u8, id from public.interests_catalog where slug in ('cloud-devops', 'hackathons', 'placements-prep')
  on conflict do nothing;

  -- Projects
  insert into public.profile_projects (profile_id, title, description, tech_stack, repo_url, highlight)
  values
    (u1, 'CodeArena Judge', 'Sandboxed online judge for PESCE coding contests with C++/Python runners.', array['Go','Docker','PostgreSQL'], 'https://github.com/aarav-pesce/codearena', true),
    (u2, 'PESCE Notes Hub', 'Semester-wise VTU syllabus notes & PYQ archive built with Next.js.', array['Next.js','TypeScript','Supabase'], 'https://github.com/diya-pesce/notes-hub', true),
    (u5, 'Smart Hostel Power Node', 'ESP32 current sensing node with MQTT telemetry dashboard.', array['Embedded C','Arduino / ESP32','KiCad'], 'https://github.com/karthik-pesce/power-node', true);

  -- Mentorship Requests & Connections
  insert into public.mentorship_requests (id, mentee_id, mentor_id, message, topics, status, response_note, responded_at)
  values
    (mr1, u4, u3, 'Hi Rohan! I am a 1st-year AIML student wanting to build my first web project and learn Git before next semester.', array['Git & GitHub','React'], 'accepted', 'Welcome to Orbitin! Let us start with Git & a mini React app this weekend.', now() - interval '3 days'),
    (mr2, u3, u1, 'Hey Aarav, looking for guidance on Codeforces Div 2 C/D problems and summer internship prep.', array['Data Structures & Algorithms','Competitive Programming'], 'pending', null, null)
  on conflict (id) do nothing;

  insert into public.mentorship_connections (mentor_id, mentee_id, request_id, focus_areas, status)
  values
    (u3, u4, mr1, array['Git & GitHub','React'], 'active')
  on conflict do nothing;

  -- Teams
  insert into public.teams (id, leader_id, title, slug, description, category, required_skills, preferred_experience, open_roles, max_members, recruitment_status, cross_department_open, event_deadline)
  values
    (
      t1, u5, 'SIH Smart Campus Energy Monitor', 'sih-smart-campus-energy',
      'Interdisciplinary Smart India Hackathon team building ESP32 sub-metering nodes + a real-time Next.js energy analytics dashboard for PESCE hostels.',
      'hardware_project',
      array['Embedded C', 'Next.js', 'TypeScript', 'PostgreSQL'],
      'Looking for 1 frontend developer and 1 backend/ML student; beginners welcome if committed.',
      '[{"role":"Frontend Dashboard Dev","slots":1,"filled":0,"skills":["Next.js","TypeScript","Tailwind CSS"]},{"role":"Backend & Anomaly Alerts","slots":1,"filled":0,"skills":["Python","PostgreSQL"]}]'::jsonb,
      5, 'open', true, current_date + 35
    ),
    (
      t2, u1, 'PESCE ICPC & CP Div-2 Squad', 'pesce-icpc-div2-squad',
      'Weekly 2-hour virtual Codeforces/AtCoder contests + post-contest upsolving sessions for PESCE students.',
      'competitive_programming',
      array['C++', 'Data Structures & Algorithms', 'Competitive Programming'],
      'Comfortable with basic STL / loops; consistent weekly attendance.',
      '[{"role":"Contest Teammate","slots":2,"filled":0,"skills":["C++","Data Structures & Algorithms"]}]'::jsonb,
      4, 'open', true, null
    ),
    (
      t3, u2, 'Mandya Transit & Campus Bus PWA', 'mandya-transit-pwa',
      'Open-source progressive web app helping PESCE day-scholars coordinate bus timings, carpools, and route updates.',
      'hackathon',
      array['Next.js', 'TypeScript', 'Supabase', 'UI/UX & Figma'],
      'Great fit for 1st/2nd year builders wanting real production experience.',
      '[{"role":"UI/UX Designer","slots":1,"filled":0,"skills":["UI/UX & Figma","Tailwind CSS"]},{"role":"Full-Stack Contributor","slots":1,"filled":0,"skills":["Next.js","Supabase"]}]'::jsonb,
      4, 'open', true, current_date + 21
    ),
    (
      t4, u8, 'Open Kannada OCR Toolkit', 'open-kannada-ocr',
      'Improving open-source OCR accuracy for printed Kannada academic PDFs using PyTorch & FastAPI.',
      'open_source',
      array['Python', 'PyTorch', 'Computer Vision', 'FastAPI'],
      'Interest in ML or Python scripting.',
      '[{"role":"ML / Dataset Engineer","slots":2,"filled":0,"skills":["Python","PyTorch"]}]'::jsonb,
      4, 'open', true, null
    )
  on conflict (id) do nothing;

  -- Teammate Listings
  insert into public.teammate_listings (profile_id, headline, bio, preferred_categories, skills, preferred_roles, availability, is_active)
  values
    (u4, '1st Year AIML student looking for a beginner-friendly Hackathon / Web team', 'Know Python & C basics, learning React and Git fast. Ready to handle docs, testing, UI components, and learn alongside seniors.', array['hackathon','software_project']::public.team_category[], array['Python','C','Git & GitHub'], array['Frontend Learner','Docs & Demo'], 'Evenings & Weekends', true),
    (u6, '2nd Year RAI builder — ROS2, OpenCV & Python available for Hardware/AI teams', 'Can build vision pipelines, Jetson/Raspberry Pi integrations, and Python backends.', array['hardware_project','hackathon']::public.team_category[], array['Python','Computer Vision','ROS 2 & Robotics'], array['AI/Vision Engineer','Robotics Integration'], 'Weekends & Tue/Fri evenings', true);

  -- Community Posts (including 1 anonymous placement/academic question)
  insert into public.community_posts (id, author_id, title, body, category, tags, is_anonymous, upvotes_count)
  values
    (p1, u1, 'How to balance VTU internals & Codeforces prep in 3rd/4th semester?', 'Many juniors ask how to manage semester exams alongside DSA. Here is our PESCE CP club weekly rhythm: 30 mins daily POTD, 1 virtual contest on Sunday morning, and dedicated notes sprints 10 days before internals.', 'programming', array['dsa','competitive-programming','study-plan'], false, 14),
    (p2, u4, 'Do we need strong math or DSA first to get into AI/ML projects in 1st year?', 'I keep seeing PyTorch everywhere, should I finish DSA basics first or start small ML projects simultaneously? Honest advice appreciated!', 'career_guidance', array['aiml','1st-year','roadmap'], true, 9),
    (p3, u2, 'Looking for PESCE teammates for upcoming 24-hour Bengaluru Hackathons', 'Planning to travel as a PESCE contingent next month. Drop your tech stack or check TeamUp if you want to form a squad!', 'hackathons', array['hackathons','bengaluru','teamup'], false, 11),
    (p4, u5, 'Best starter kits & lab tips for ECE 3rd sem Digital Electronics & Verilog?', 'Sharing recommendations on Icarus Verilog, GTKWave, and ESP32 starter boards available locally or online.', 'academics', array['ece','verilog','embedded'], false, 7)
  on conflict (id) do nothing;

  insert into public.community_comments (post_id, author_id, body, is_anonymous)
  values
    (p1, u3, 'The Sunday virtual contest + upsolving 1 extra problem really worked for me in Sem 3!', false),
    (p2, u6, 'Start with Python + NumPy + one mini project alongside basic arrays/strings in DSA—they reinforce each other well.', false),
    (p2, u1, 'Agreed! Do not wait to master graphs/DP before building your first Python notebook.', false);

  -- Learning Resources
  insert into public.learning_resources (author_id, title, description, resource_type, category, tags, content_markdown, difficulty, department_relevance, bookmarks_count)
  values
    (u1, 'PESCE 4-Year DSA & Product Placement Roadmap', 'A realistic semester-by-semester roadmap from 1st year C/C++ basics to 4th year system design & mock interviews.', 'roadmap', 'Placements & DSA', array['dsa','placements','roadmap','cpp'], E'# PESCE 4-Year Roadmap\n\n## Year 1: Foundations\n- Master C/C++ or Python syntax, Git, and build 2 small CLI/web projects.\n\n## Year 2: Core DSA & Development\n- Arrays, Trees, Graphs, DP + one full-stack framework.\n\n## Year 3: Internships & System Design\n- OS, DBMS, CN fundamentals + 2 deployed projects.\n\n## Year 4: Mock Interviews\n- Company-specific revision & peer mocks on Orbitin.', 'beginner', array['CSE','ISE','AIML','DS','MCA'], 18),
    (u2, 'Next.js 16 + Supabase Starter Architecture Notes', 'Quick reference on App Router Server Components, @supabase/ssr cookies, and RLS patterns for hackathon speed.', 'notes', 'Web Development', array['nextjs','supabase','typescript'], null, 'intermediate', array['CSE','ISE','CSBS','MCA'], 12),
    (u5, 'ECE & VLSI Mini-Project Ideas with ESP32 & Verilog', 'Curated list of 8 practical hardware + FPGA project ideas suitable for 2nd & 3rd year PESCE mini-projects.', 'project_idea', 'Hardware & VLSI', array['esp32','verilog','vlsi','iot'], null, 'beginner', array['ECE','EEE','VLSI','RAI'], 9);

  -- Direct conversation + sample messages between Rohan (u3) and Sneha (u4)
  dm1 := '50000000-0000-4000-8000-000000000001';
  insert into public.conversations (id, type, direct_key)
  values (dm1, 'direct', u3::text || ':' || u4::text)
  on conflict (direct_key) do nothing;

  insert into public.conversation_participants (conversation_id, profile_id)
  values (dm1, u3), (dm1, u4)
  on conflict do nothing;

  insert into public.messages (conversation_id, sender_id, body)
  values
    (dm1, u4, 'Hi Rohan! Thanks for accepting my mentorship request!'),
    (dm1, u3, 'Anytime Sneha! Let us set up Git & VS Code first, then build a small portfolio page this week.');
end
$$;
