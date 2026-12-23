import { chunkText } from '../services/ragUtils.js';

const IMG_PHYSICS = '/src/assets/images/course_banner_physics_1797942892253.jpg';
const IMG_CS = '/src/assets/images/course_banner_cs_1797942892704.jpg';
const IMG_BIO = '/src/assets/images/course_banner_bio_1797942892071.jpg';

export function buildOakridgeSeed(now = new Date().toISOString()) {
  const inst = 'inst_oakridge';
  const wrap = (collection, items) =>
    items.map((item) => ({
      id: item.id,
      institutionId: inst,
      collection,
      data: item,
      createdAt: item.createdAt || now,
      updatedAt: now,
    }));

  const students = [
    { id: 'oak_stu_01', rollNo: 'OIA-26-001', name: 'Olivia Grant', email: 'o.grant@oakridge.edu', department: 'Sciences', classSection: 'GR12-A', guardian: 'Daniel Grant', phone: '+1 416-555-0140', attendance: 97.2, gpa: 3.91, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'oak_stu_02', rollNo: 'OIA-26-002', name: 'Mateo Silva', email: 'm.silva@oakridge.edu', department: 'Mathematics', classSection: 'GR12-A', guardian: 'Lucia Silva', phone: '+1 416-555-0155', attendance: 91.4, gpa: 3.62, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'oak_stu_03', rollNo: 'OIA-26-003', name: 'Hannah Park', email: 'h.park@oakridge.edu', department: 'Humanities', classSection: 'GR11-B', guardian: 'Jin Park', phone: '+1 416-555-0171', attendance: 74.0, gpa: 2.75, feeStatus: 'Overdue', riskLevel: 'High', status: 'Active' },
    { id: 'oak_stu_04', rollNo: 'OIA-26-004', name: 'Benji Osei', email: 'b.osei@oakridge.edu', department: 'Computer Studies', classSection: 'GR12-B', guardian: 'Ama Osei', phone: '+1 416-555-0188', attendance: 94.8, gpa: 3.84, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'oak_stu_05', rollNo: 'OIA-26-005', name: 'Grace Liu', email: 'g.liu@oakridge.edu', department: 'Sciences', classSection: 'GR11-A', guardian: 'Ming Liu', phone: '+1 416-555-0192', attendance: 88.5, gpa: 3.44, feeStatus: 'Partial', riskLevel: 'Medium', status: 'Active' },
  ];

  const teachers = [
    { id: 'oak_tch_01', employeeId: 'OIA-F10', name: 'Dr. Nathan Brooks', email: 'n.brooks@oakridge.edu', department: 'Sciences', designation: 'Department Lead', subjects: 'IB Physics, Chemistry', classes: 4, rating: 4.9, workloadHrs: 18, status: 'Active' },
    { id: 'oak_tch_02', employeeId: 'OIA-F14', name: 'Ms. Claire Moreau', email: 'c.moreau@oakridge.edu', department: 'Humanities', designation: 'Senior Teacher', subjects: 'World History, Rhetoric', classes: 5, rating: 4.7, workloadHrs: 20, status: 'Active' },
    { id: 'oak_tch_03', employeeId: 'OIA-F19', name: 'Mr. Vikram Shah', email: 'v.shah@oakridge.edu', department: 'Computer Studies', designation: 'Lead Educator', subjects: 'Python, Data Science', classes: 4, rating: 4.8, workloadHrs: 19, status: 'Active' },
  ];

  const departments = [
    { id: 'oak_dep_01', code: 'SCI', name: 'Sciences', head: 'Dr. Nathan Brooks', facultyCount: 24, studentCount: 410, avgGpa: 3.68, budget: '$640K', status: 'Active' },
    { id: 'oak_dep_02', code: 'MAT', name: 'Mathematics', head: 'Ms. Sarah Lin', facultyCount: 18, studentCount: 380, avgGpa: 3.62, budget: '$490K', status: 'Active' },
    { id: 'oak_dep_03', code: 'HUM', name: 'Humanities', head: 'Ms. Claire Moreau', facultyCount: 21, studentCount: 320, avgGpa: 3.21, budget: '$420K', status: 'Active' },
    { id: 'oak_dep_04', code: 'CST', name: 'Computer Studies', head: 'Mr. Vikram Shah', facultyCount: 14, studentCount: 302, avgGpa: 3.84, budget: '$510K', status: 'Active' },
  ];

  const classes = [
    { id: 'oak_cls_01', name: 'GR12-A', department: 'Sciences', semester: 'Winter 2027', advisor: 'Dr. Nathan Brooks', enrolled: 28, capacity: 32, room: 'North Wing 201', attendanceRate: 94.3 },
    { id: 'oak_cls_02', name: 'GR12-B', department: 'Computer Studies', semester: 'Winter 2027', advisor: 'Mr. Vikram Shah', enrolled: 26, capacity: 30, room: 'Innovation Lab 1', attendanceRate: 94.8 },
    { id: 'oak_cls_03', name: 'GR11-B', department: 'Humanities', semester: 'Winter 2027', advisor: 'Ms. Claire Moreau', enrolled: 24, capacity: 28, room: 'Atrium Room 108', attendanceRate: 83.2 },
  ];

  const subjects = [
    { id: 'oak_sub_01', code: 'IB-PHY', name: 'IB Physics HL', department: 'Sciences', credits: 4, weeklyHours: 5, faculty: 'Dr. Nathan Brooks', status: 'Core' },
    { id: 'oak_sub_02', code: 'IB-CS', name: 'Computer Science SL', department: 'Computer Studies', credits: 4, weeklyHours: 4, faculty: 'Mr. Vikram Shah', status: 'Elective' },
    { id: 'oak_sub_03', code: 'IB-BIO', name: 'Environmental & Cell Biology', department: 'Sciences', credits: 4, weeklyHours: 4, faculty: 'Dr. Nathan Brooks', status: 'Core' },
  ];

  const courses = [
    { id: 'oak_crs_01', code: 'IB-PHY', title: 'IB Physics Higher Level', instructor: 'Dr. Nathan Brooks', department: 'Sciences', enrolled: 82, modules: 10, completion: 79, banner: IMG_PHYSICS, status: 'Active', description: 'Mechanics, waves, electromagnetism, and experimental inquiry lab portfolio.' },
    { id: 'oak_crs_02', code: 'IB-CS', title: 'Foundations of Python & Data Science', instructor: 'Mr. Vikram Shah', department: 'Computer Studies', enrolled: 64, modules: 8, completion: 86, banner: IMG_CS, status: 'Active', description: 'Algorithmic thinking, pandas notebooks, visualization, and ethical AI literacy.' },
    { id: 'oak_crs_03', code: 'IB-BIO', title: 'Applied Ecology & Cell Systems', instructor: 'Dr. Nathan Brooks', department: 'Sciences', enrolled: 58, modules: 9, completion: 71, banner: IMG_BIO, status: 'Active', description: 'Ecosystem modeling, cellular transport, and climate biodiversity field work.' },
  ];

  const curriculum = [
    { id: 'oak_cur_01', subject: 'IB Physics Higher Level', unit: 'Topic 1: Thermal & Wave Physics', topics: 'Specific heat capacity, simple harmonic motion, standing waves', hours: 8, progress: 100, status: 'Completed' },
    { id: 'oak_cur_02', subject: 'IB Physics Higher Level', unit: 'Topic 2: Electromagnetic Induction', topics: 'Faraday law, Lenz law, transformers, AC circuits', hours: 10, progress: 65, status: 'In Progress' },
    { id: 'oak_cur_03', subject: 'Foundations of Python & Data Science', unit: 'Unit 3: Statistical Modeling', topics: 'Linear regression, validation splits, data hygiene', hours: 6, progress: 80, status: 'In Progress' },
  ];

  const materials = [
    { id: 'oak_mat_01', title: 'IB Physics IA Lab Rubric Guide', subject: 'Sciences', type: 'Study Guide', size: '1.6 MB', uploadedBy: 'Dr. Nathan Brooks', downloads: 142, updatedAt: '2026-12-19' },
    { id: 'oak_mat_02', title: 'Python Data Cleaning Notebook Pack', subject: 'Computer Studies', type: 'Workbook', size: '3.2 MB', uploadedBy: 'Mr. Vikram Shah', downloads: 118, updatedAt: '2026-12-17' },
  ];

  const videos = [
    { id: 'oak_vid_01', title: 'Electromagnetic Induction Demo Bench', course: 'IB-PHY', instructor: 'Dr. Nathan Brooks', duration: '34:12', views: 510, recordedAt: '2026-12-18', thumbnail: IMG_PHYSICS, transcriptReady: true, summary: 'Covers magnetic flux changes, Lenz law directionality, and step-up transformer coil ratios.' },
    { id: 'oak_vid_02', title: 'Exploratory Data Analysis with Pandas', course: 'IB-CS', instructor: 'Mr. Vikram Shah', duration: '41:50', views: 640, recordedAt: '2026-12-16', thumbnail: IMG_CS, transcriptReady: true, summary: 'Walks through missing value handling, group aggregations, and plotting clear distributions.' },
  ];

  const assignments = [
    { id: 'oak_asg_01', title: 'Induction Coil Lab Analysis', course: 'IB-PHY', classSection: 'GR12-A', dueDate: '2026-12-29', totalMarks: 40, submitted: 22, totalStudents: 28, status: 'Open', instructions: 'Submit your coil voltage ratio table, uncertainty propagation, and conclusion.' },
    { id: 'oak_asg_02', title: 'Toronto Weather Dataset Report', course: 'IB-CS', classSection: 'GR12-B', dueDate: '2026-12-27', totalMarks: 50, submitted: 24, totalStudents: 26, status: 'Open', instructions: 'Summarize seasonal temperature variance and attach your findings.' },
  ];

  const exams = [
    { id: 'oak_exm_01', title: 'Winter Mock: IB Physics HL', course: 'IB-PHY', date: '2027-01-14', durationMin: 120, totalMarks: 100, venue: 'North Hall', mode: 'Hybrid', status: 'Scheduled' },
  ];

  const questions = [
    { id: 'oak_q_01', subject: 'Sciences', topic: 'Electromagnetism', difficulty: 'Medium', type: 'MCQ', marks: 2, prompt: 'According to Lenz’s Law, an induced current always flows in a direction that:', options: ['Opposes the change in magnetic flux', 'Matches the external magnetic field', 'Eliminates resistance in the coil', 'Maximizes coil temperature'], answer: 'Opposes the change in magnetic flux' },
    { id: 'oak_q_02', subject: 'Computer Studies', topic: 'Data Science', difficulty: 'Easy', type: 'MCQ', marks: 2, prompt: 'Which metric best resists distortion from extreme outliers in a numeric dataset?', options: ['Median', 'Mean', 'Range', 'Variance'], answer: 'Median' },
  ];

  const results = [
    { id: 'oak_res_01', studentName: 'Olivia Grant', rollNo: 'OIA-26-001', course: 'IB-PHY', exam: 'Autumn Term Exam', score: 95, maxScore: 100, grade: 'A+', gpaPoints: 4.0, status: 'Published' },
    { id: 'oak_res_02', studentName: 'Mateo Silva', rollNo: 'OIA-26-002', course: 'IB-PHY', exam: 'Autumn Term Exam', score: 86, maxScore: 100, grade: 'B+', gpaPoints: 3.3, status: 'Published' },
    { id: 'oak_res_03', studentName: 'Benji Osei', rollNo: 'OIA-26-004', course: 'IB-CS', exam: 'Python Practical', score: 92, maxScore: 100, grade: 'A', gpaPoints: 3.8, status: 'Published' },
  ];

  const attendance = [
    { id: 'oak_att_01', date: '2026-12-22', classSection: 'GR12-A', studentName: 'Olivia Grant', rollNo: 'OIA-26-001', status: 'Present', markedBy: 'Dr. Nathan Brooks' },
    { id: 'oak_att_02', date: '2026-12-22', classSection: 'GR12-A', studentName: 'Mateo Silva', rollNo: 'OIA-26-002', status: 'Present', markedBy: 'Dr. Nathan Brooks' },
    { id: 'oak_att_03', date: '2026-12-22', classSection: 'GR11-B', studentName: 'Hannah Park', rollNo: 'OIA-26-003', status: 'Absent', markedBy: 'Ms. Claire Moreau' },
  ];

  const timetable = [
    { id: 'oak_tt_01', day: 'Monday', time: '08:45 – 10:00', subject: 'IB Physics HL', classSection: 'GR12-A', faculty: 'Dr. Nathan Brooks', room: 'North 201' },
    { id: 'oak_tt_02', day: 'Tuesday', time: '10:15 – 11:30', subject: 'Python & Data Science', classSection: 'GR12-B', faculty: 'Mr. Vikram Shah', room: 'Lab 1' },
    { id: 'oak_tt_03', day: 'Thursday', time: '13:00 – 14:15', subject: 'Applied Ecology', classSection: 'GR12-A', faculty: 'Dr. Nathan Brooks', room: 'Bio Room 3' },
  ];

  const liveClasses = [
    { id: 'oak_live_01', title: 'IB Physics HL Exam Technique Clinic', course: 'IB-PHY', host: 'Dr. Nathan Brooks', scheduledAt: 'Today · 15:00', participants: 26, status: 'Live' },
  ];

  const fees = [
    { id: 'oak_fee_01', invoiceNo: 'OIA-2026-101', studentName: 'Olivia Grant', classSection: 'GR12-A', category: 'Annual IB Tuition', amount: 6400, paid: 6400, dueDate: '2026-10-01', status: 'Paid' },
    { id: 'oak_fee_02', invoiceNo: 'OIA-2026-102', studentName: 'Hannah Park', classSection: 'GR11-B', category: 'Annual IB Tuition', amount: 6400, paid: 2400, dueDate: '2026-11-15', status: 'Overdue' },
  ];

  const certificates = [
    { id: 'oak_crt_01', certNo: 'OIA-2026-301', recipient: 'Olivia Grant', title: 'IB Science Excellence Award', issueDate: '2026-12-15', category: 'Honor Roll', status: 'Issued' },
  ];

  const events = [
    { id: 'oak_evt_01', title: 'Oakridge Winter Science Showcase', date: '2026-12-30', category: 'Academic', venue: 'Main Commons', attendees: 220, organizer: 'Sciences Dept', status: 'Published' },
    { id: 'oak_evt_02', title: 'University Applications Evening', date: '2027-01-19', category: 'Community', venue: 'Library Hall', attendees: 150, organizer: 'Counseling', status: 'Published' },
  ];

  const notifications = [
    { id: 'oak_ntf_01', title: 'Oakridge Winter Mock Schedule Released', body: 'Grade 12 mock assessments begin January 14 in North Hall.', category: 'Academic', audience: 'All', createdAt: now, read: false },
  ];

  const settings = [
    {
      id: 'oak_set_primary',
      institutionName: 'Oakridge International Academy',
      academicYear: '2026–2027',
      currentTerm: 'Winter Term',
      timezone: 'America/Toronto',
      minAttendancePercent: 80,
      gradingScale: '4.0 GPA Scale',
      ragChunkSize: 700,
      ragOverlap: 120,
      updatedAt: now,
    },
  ];

  const handbook = `Oakridge International Academy Student Handbook (2026–2027).

Attendance Policy: Oakridge scholars must maintain at least 80% attendance in each IB course to remain eligible for mock and external assessments. Students below 80% meet with their homeroom advisor.

Assessment & Academic Honesty: Internal Assessments must reflect original student inquiry, properly citing all references and AI-assisted brainstorming notes.`;

  const ragDocuments = [
    {
      id: 'oak_rag_01',
      institutionId: inst,
      title: 'Oakridge IB Student Handbook 2026–27',
      fileName: 'oakridge_handbook.md',
      category: 'Policy Handbook',
      subject: 'Administration',
      mimeType: 'text/markdown',
      sizeBytes: handbook.length,
      allowedRoles: ['admin', 'principal', 'teacher', 'student'],
      uploadedBy: 'usr_super',
      uploadedByName: 'Eleanor Vance',
      chunkCount: chunkText(handbook).length,
      embeddingModel: 'gemini-embedding-2',
      status: 'indexed',
      summary: '80% IB attendance policy and Internal Assessment academic honesty guidelines for Oakridge.',
      createdAt: '2026-12-12T09:00:00.000Z',
    },
  ];

  const ragChunks = chunkText(handbook).map((c) => ({
    id: `oak_chk_01_${c.chunkIndex}`,
    documentId: 'oak_rag_01',
    institutionId: inst,
    documentTitle: ragDocuments[0].title,
    subject: 'Administration',
    allowedRoles: ragDocuments[0].allowedRoles,
    ...c,
    embedding: [],
    createdAt: '2026-12-12T09:00:00.000Z',
  }));

  return {
    entities: [
      ...wrap('students', students),
      ...wrap('teachers', teachers),
      ...wrap('departments', departments),
      ...wrap('classes', classes),
      ...wrap('subjects', subjects),
      ...wrap('courses', courses),
      ...wrap('curriculum', curriculum),
      ...wrap('materials', materials),
      ...wrap('videos', videos),
      ...wrap('assignments', assignments),
      ...wrap('exams', exams),
      ...wrap('questions', questions),
      ...wrap('results', results),
      ...wrap('attendance', attendance),
      ...wrap('timetable', timetable),
      ...wrap('liveClasses', liveClasses),
      ...wrap('fees', fees),
      ...wrap('certificates', certificates),
      ...wrap('events', events),
      ...wrap('notifications', notifications),
      ...wrap('settings', settings),
    ],
    ragDocuments,
    ragChunks,
  };
}
