import crypto from 'crypto';
import { hashPassword } from '../utils/security.js';
import { chunkText } from '../services/ragUtils.js';
import { buildOakridgeSeed } from './oakridgeSeed.js';

const IMG_PHYSICS = '/src/assets/images/course_banner_physics_1797942892253.jpg';
const IMG_CS = '/src/assets/images/course_banner_cs_1797942892704.jpg';
const IMG_BIO = '/src/assets/images/course_banner_bio_1797942892071.jpg';

// Generate an unreachable random password hash for preview demo accounts;
// preview users authenticate via POST /api/auth/demo-session (when ENABLE_DEMO_MODE=true)
// or register their own real account via POST /api/auth/register.
function lockedDemoHash() {
  return hashPassword(crypto.randomBytes(24).toString('hex'));
}

export function buildSeedData() {
  const inst1 = 'inst_meridian';
  const inst2 = 'inst_oakridge';
  const now = new Date().toISOString();

  const institutions = [
    {
      id: inst1,
      name: 'Meridian Institute of Technology',
      code: 'MIT-2026',
      type: 'university',
      city: 'Boston',
      country: 'United States',
      status: 'active',
      plan: 'enterprise',
      studentCapacity: 4800,
      domain: 'meridian.edu',
      activeStudents: 3842,
      facultyCount: 214,
      createdAt: '2024-08-12T08:00:00.000Z',
    },
    {
      id: inst2,
      name: 'Oakridge International Academy',
      code: 'OIA-2026',
      type: 'k12',
      city: 'Toronto',
      country: 'Canada',
      status: 'active',
      plan: 'growth',
      studentCapacity: 1800,
      domain: 'oakridge.edu',
      activeStudents: 1412,
      facultyCount: 96,
      createdAt: '2025-01-20T09:30:00.000Z',
    },
  ];

  const users = [
    {
      id: 'usr_super',
      institutionId: inst1,
      name: 'Eleanor Vance',
      email: 'eleanor.vance@scholaris.platform',
      passwordHash: lockedDemoHash(),
      role: 'super_admin',
      department: 'Platform Governance',
      title: 'Chief Platform Officer',
      status: 'active',
      avatarInitials: 'EV',
      createdAt: '2024-08-12T08:00:00.000Z',
    },
    {
      id: 'usr_admin',
      institutionId: inst1,
      name: 'Marcus Sterling',
      email: 'm.sterling@meridian.edu',
      passwordHash: lockedDemoHash(),
      role: 'admin',
      department: 'Operations & ERP',
      title: 'Campus Systems Administrator',
      status: 'active',
      avatarInitials: 'MS',
      createdAt: '2024-09-01T10:00:00.000Z',
    },
    {
      id: 'usr_principal',
      institutionId: inst1,
      name: 'Dr. Aris Thorne',
      email: 'a.thorne@meridian.edu',
      passwordHash: lockedDemoHash(),
      role: 'principal',
      department: 'Academic Affairs',
      title: 'Dean & Principal',
      status: 'active',
      avatarInitials: 'AT',
      createdAt: '2024-09-05T11:00:00.000Z',
    },
    {
      id: 'usr_teacher',
      institutionId: inst1,
      name: 'Prof. Elena Rostova',
      email: 'e.rostova@meridian.edu',
      passwordHash: lockedDemoHash(),
      role: 'teacher',
      department: 'Physics & Applied Sciences',
      title: 'Senior Faculty — Physics',
      status: 'active',
      avatarInitials: 'ER',
      createdAt: '2024-09-10T12:00:00.000Z',
    },
    {
      id: 'usr_student',
      institutionId: inst1,
      name: 'Aarav Patel',
      email: 'aarav.patel@student.meridian.edu',
      passwordHash: lockedDemoHash(),
      role: 'student',
      department: 'Computer Science',
      classSection: 'CS-2026-A',
      title: 'Undergraduate Scholar',
      status: 'active',
      avatarInitials: 'AP',
      createdAt: '2025-01-15T08:00:00.000Z',
    },
  ];

  const makeEntities = (collection, items, institutionId = inst1) =>
    items.map((item) => ({
      id: item.id,
      institutionId: item.institutionId || institutionId,
      collection,
      data: item,
      createdAt: item.createdAt || now,
      updatedAt: now,
    }));

  const students = [
    { id: 'stu_01', rollNo: 'MRD-26-001', name: 'Aarav Patel', email: 'aarav.patel@student.meridian.edu', department: 'Computer Science', classSection: 'CS-2026-A', guardian: 'Rajesh Patel', phone: '+1 617-555-0114', attendance: 96.4, gpa: 3.92, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'stu_02', rollNo: 'MRD-26-002', name: 'Sophia Chen', email: 'sophia.chen@student.meridian.edu', department: 'Physics', classSection: 'PH-2026-A', guardian: 'Wei Chen', phone: '+1 617-555-0128', attendance: 98.1, gpa: 3.97, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'stu_03', rollNo: 'MRD-26-003', name: 'Liam O’Connor', email: 'liam.oconnor@student.meridian.edu', department: 'Computer Science', classSection: 'CS-2026-A', guardian: 'Claire O’Connor', phone: '+1 617-555-0142', attendance: 71.8, gpa: 2.64, feeStatus: 'Overdue', riskLevel: 'High', status: 'Active' },
    { id: 'stu_04', rollNo: 'MRD-26-004', name: 'Zara Al-Mansoor', email: 'zara.almansoor@student.meridian.edu', department: 'Biological Sciences', classSection: 'BIO-2026-B', guardian: 'Tariq Al-Mansoor', phone: '+1 617-555-0167', attendance: 93.2, gpa: 3.74, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'stu_05', rollNo: 'MRD-26-005', name: 'Noah Takahashi', email: 'noah.t@student.meridian.edu', department: 'Mathematics', classSection: 'MA-2026-A', guardian: 'Kenji Takahashi', phone: '+1 617-555-0181', attendance: 84.5, gpa: 3.18, feeStatus: 'Partial', riskLevel: 'Medium', status: 'Active' },
    { id: 'stu_06', rollNo: 'MRD-26-006', name: 'Maya Deshmukh', email: 'maya.d@student.meridian.edu', department: 'Electrical Engineering', classSection: 'EE-2026-A', guardian: 'Anil Deshmukh', phone: '+1 617-555-0194', attendance: 95.0, gpa: 3.85, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'stu_07', rollNo: 'MRD-26-007', name: 'Ethan Morales', email: 'ethan.m@student.meridian.edu', department: 'Physics', classSection: 'PH-2026-B', guardian: 'Sofia Morales', phone: '+1 617-555-0205', attendance: 76.2, gpa: 2.81, feeStatus: 'Overdue', riskLevel: 'High', status: 'Active' },
    { id: 'stu_08', rollNo: 'MRD-26-008', name: 'Amara Okafor', email: 'amara.o@student.meridian.edu', department: 'Biological Sciences', classSection: 'BIO-2026-A', guardian: 'Chidi Okafor', phone: '+1 617-555-0219', attendance: 97.5, gpa: 3.94, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'stu_09', rollNo: 'MRD-26-009', name: 'Lucas Lindholm', email: 'lucas.l@student.meridian.edu', department: 'Mathematics', classSection: 'MA-2026-B', guardian: 'Erik Lindholm', phone: '+1 617-555-0233', attendance: 89.4, gpa: 3.41, feeStatus: 'Paid', riskLevel: 'Low', status: 'Active' },
    { id: 'stu_10', rollNo: 'MRD-26-010', name: 'Chloe Dubois', email: 'chloe.d@student.meridian.edu', department: 'Computer Science', classSection: 'CS-2026-B', guardian: 'Marc Dubois', phone: '+1 617-555-0248', attendance: 81.0, gpa: 3.05, feeStatus: 'Partial', riskLevel: 'Medium', status: 'Active' },
  ];

  const teachers = [
    { id: 'tch_01', employeeId: 'FAC-104', name: 'Prof. Elena Rostova', email: 'e.rostova@meridian.edu', department: 'Physics', designation: 'Professor', subjects: 'Quantum Mechanics, Optics', classes: 4, rating: 4.9, workloadHrs: 18, status: 'Active' },
    { id: 'tch_02', employeeId: 'FAC-112', name: 'Dr. David Kim', email: 'd.kim@meridian.edu', department: 'Computer Science', designation: 'Associate Professor', subjects: 'Algorithms, Distributed Systems', classes: 5, rating: 4.8, workloadHrs: 20, status: 'Active' },
    { id: 'tch_03', employeeId: 'FAC-119', name: 'Dr. Priya Nair', email: 'p.nair@meridian.edu', department: 'Biological Sciences', designation: 'Professor', subjects: 'Molecular Biology, Genetics', classes: 3, rating: 4.9, workloadHrs: 16, status: 'Active' },
    { id: 'tch_04', employeeId: 'FAC-127', name: 'Prof. Julian Mercer', email: 'j.mercer@meridian.edu', department: 'Mathematics', designation: 'Senior Lecturer', subjects: 'Linear Algebra, Calculus III', classes: 5, rating: 4.6, workloadHrs: 21, status: 'Active' },
    { id: 'tch_05', employeeId: 'FAC-134', name: 'Dr. Hannah Brooks', email: 'h.brooks@meridian.edu', department: 'Electrical Engineering', designation: 'Associate Professor', subjects: 'Digital Logic, Signal Processing', classes: 4, rating: 4.7, workloadHrs: 19, status: 'Active' },
    { id: 'tch_06', employeeId: 'FAC-141', name: 'Prof. Omar Farooq', email: 'o.farooq@meridian.edu', department: 'Computer Science', designation: 'Assistant Professor', subjects: 'Machine Learning, NLP', classes: 4, rating: 4.8, workloadHrs: 18, status: 'Active' },
  ];

  const departments = [
    { id: 'dep_01', code: 'CS', name: 'Computer Science', head: 'Dr. David Kim', facultyCount: 42, studentCount: 980, avgGpa: 3.58, budget: '$1.42M', status: 'Active' },
    { id: 'dep_02', code: 'PHY', name: 'Physics', head: 'Prof. Elena Rostova', facultyCount: 28, studentCount: 490, avgGpa: 3.64, budget: '$1.18M', status: 'Active' },
    { id: 'dep_03', code: 'BIO', name: 'Biological Sciences', head: 'Dr. Priya Nair', facultyCount: 31, studentCount: 620, avgGpa: 3.71, budget: '$1.31M', status: 'Active' },
    { id: 'dep_04', code: 'MAT', name: 'Mathematics', head: 'Prof. Julian Mercer', facultyCount: 24, studentCount: 410, avgGpa: 3.49, budget: '$780K', status: 'Active' },
    { id: 'dep_05', code: 'EE', name: 'Electrical Engineering', head: 'Dr. Hannah Brooks', facultyCount: 34, studentCount: 720, avgGpa: 3.52, budget: '$1.56M', status: 'Active' },
  ];

  const classes = [
    { id: 'cls_01', name: 'CS-2026-A', department: 'Computer Science', semester: 'Fall 2026', advisor: 'Dr. David Kim', enrolled: 44, capacity: 48, room: 'Turing Hall 204', attendanceRate: 93.4 },
    { id: 'cls_02', name: 'CS-2026-B', department: 'Computer Science', semester: 'Fall 2026', advisor: 'Prof. Omar Farooq', enrolled: 42, capacity: 48, room: 'Turing Hall 208', attendanceRate: 90.2 },
    { id: 'cls_03', name: 'PH-2026-A', department: 'Physics', semester: 'Fall 2026', advisor: 'Prof. Elena Rostova', enrolled: 36, capacity: 40, room: 'Maxwell Lab 102', attendanceRate: 95.8 },
    { id: 'cls_04', name: 'BIO-2026-A', department: 'Biological Sciences', semester: 'Fall 2026', advisor: 'Dr. Priya Nair', enrolled: 38, capacity: 42, room: 'Franklin Wing 310', attendanceRate: 94.1 },
    { id: 'cls_05', name: 'MA-2026-A', department: 'Mathematics', semester: 'Fall 2026', advisor: 'Prof. Julian Mercer', enrolled: 31, capacity: 36, room: 'Euler Building 114', attendanceRate: 88.6 },
    { id: 'cls_06', name: 'EE-2026-A', department: 'Electrical Engineering', semester: 'Fall 2026', advisor: 'Dr. Hannah Brooks', enrolled: 40, capacity: 44, room: 'Tesla Center 405', attendanceRate: 92.7 },
  ];

  const subjects = [
    { id: 'sub_01', code: 'PHYS-301', name: 'Quantum Mechanics & Wave Optics', department: 'Physics', credits: 4, weeklyHours: 5, faculty: 'Prof. Elena Rostova', status: 'Core' },
    { id: 'sub_02', code: 'CS-240', name: 'Data Structures & Distributed Algorithms', department: 'Computer Science', credits: 4, weeklyHours: 5, faculty: 'Dr. David Kim', status: 'Core' },
    { id: 'sub_03', code: 'BIO-215', name: 'Molecular Genetics & Cell Signaling', department: 'Biological Sciences', credits: 4, weeklyHours: 4, faculty: 'Dr. Priya Nair', status: 'Core' },
    { id: 'sub_04', code: 'CS-410', name: 'Applied Machine Learning & RAG Systems', department: 'Computer Science', credits: 3, weeklyHours: 4, faculty: 'Prof. Omar Farooq', status: 'Elective' },
    { id: 'sub_05', code: 'MATH-220', name: 'Linear Algebra & Eigenvalue Theory', department: 'Mathematics', credits: 3, weeklyHours: 4, faculty: 'Prof. Julian Mercer', status: 'Core' },
    { id: 'sub_06', code: 'EE-310', name: 'Digital Signal Processing', department: 'Electrical Engineering', credits: 4, weeklyHours: 5, faculty: 'Dr. Hannah Brooks', status: 'Core' },
  ];

  const courses = [
    { id: 'crs_01', code: 'PHYS-301', title: 'Quantum Mechanics & Wave Optics', instructor: 'Prof. Elena Rostova', department: 'Physics', enrolled: 142, modules: 12, completion: 74, banner: IMG_PHYSICS, status: 'Active', description: 'Wave-particle duality, Schrödinger equation, optical interference, and quantum tunneling with lab simulations.' },
    { id: 'crs_02', code: 'CS-240', title: 'Distributed Algorithms & Systems', instructor: 'Dr. David Kim', department: 'Computer Science', enrolled: 218, modules: 14, completion: 68, banner: IMG_CS, status: 'Active', description: 'Consensus protocols, vector clocks, graph algorithms, caching, and fault-tolerant architecture.' },
    { id: 'crs_03', code: 'BIO-215', title: 'Molecular Genetics & Cellular Biology', instructor: 'Dr. Priya Nair', department: 'Biological Sciences', enrolled: 164, modules: 10, completion: 82, banner: IMG_BIO, status: 'Active', description: 'DNA replication, gene expression regulation, CRISPR editing, and metabolic signaling pathways.' },
    { id: 'crs_04', code: 'CS-410', title: 'Applied Machine Learning & RAG', instructor: 'Prof. Omar Farooq', department: 'Computer Science', enrolled: 186, modules: 11, completion: 61, banner: IMG_CS, status: 'Active', description: 'Transformer architectures, dense vector retrieval, evaluation rubrics, and enterprise AI systems.' },
  ];

  const curriculum = [
    { id: 'cur_01', subject: 'Quantum Mechanics & Wave Optics', unit: 'Unit 1: Wave-Particle Duality', topics: 'Photoelectric effect, de Broglie wavelength, Heisenberg uncertainty', hours: 8, progress: 100, status: 'Completed' },
    { id: 'cur_02', subject: 'Quantum Mechanics & Wave Optics', unit: 'Unit 2: Schrödinger Equation', topics: 'Infinite potential well, harmonic oscillator, tunneling barriers', hours: 10, progress: 85, status: 'In Progress' },
    { id: 'cur_03', subject: 'Distributed Algorithms & Systems', unit: 'Unit 3: Consensus & Replication', topics: 'Raft, Paxos, quorum reads/writes, linearizability', hours: 9, progress: 60, status: 'In Progress' },
    { id: 'cur_04', subject: 'Molecular Genetics & Cell Signaling', unit: 'Unit 4: CRISPR & Gene Editing', topics: 'Cas9 mechanisms, guide RNA design, ethical frameworks', hours: 6, progress: 40, status: 'Scheduled' },
    { id: 'cur_05', subject: 'Linear Algebra & Eigenvalue Theory', unit: 'Unit 2: Matrix Decompositions', topics: 'SVD, PCA intuition, orthogonality, spectral theorem', hours: 8, progress: 75, status: 'In Progress' },
  ];

  const materials = [
    { id: 'mat_01', title: 'Schrödinger Equation Lecture Deck', subject: 'Physics', type: 'PDF Slides', size: '4.8 MB', uploadedBy: 'Prof. Elena Rostova', downloads: 312, updatedAt: '2026-12-18' },
    { id: 'mat_02', title: 'Raft Consensus Reference Paper Notes', subject: 'Computer Science', type: 'Study Guide', size: '2.1 MB', uploadedBy: 'Dr. David Kim', downloads: 428, updatedAt: '2026-12-16' },
    { id: 'mat_03', title: 'Cellular Respiration Diagram Pack', subject: 'Biological Sciences', type: 'Workbook', size: '6.3 MB', uploadedBy: 'Dr. Priya Nair', downloads: 259, updatedAt: '2026-12-14' },
    { id: 'mat_04', title: 'Eigenvalues & SVD Practice Workbook', subject: 'Mathematics', type: 'PDF Sheet', size: '1.9 MB', uploadedBy: 'Prof. Julian Mercer', downloads: 194, updatedAt: '2026-12-11' },
  ];

  const videos = [
    { id: 'vid_01', title: 'Optical Prism Dispersion & Interference Lab', course: 'PHYS-301', instructor: 'Prof. Elena Rostova', duration: '42:18', views: 1240, recordedAt: '2026-12-19', thumbnail: IMG_PHYSICS, transcriptReady: true },
    { id: 'vid_02', title: 'Designing Fault-Tolerant Message Queues', course: 'CS-240', instructor: 'Dr. David Kim', duration: '56:04', views: 1890, recordedAt: '2026-12-17', thumbnail: IMG_CS, transcriptReady: true },
    { id: 'vid_03', title: 'Fluorescence Microscopy Walkthrough', course: 'BIO-215', instructor: 'Dr. Priya Nair', duration: '38:45', views: 960, recordedAt: '2026-12-15', thumbnail: IMG_BIO, transcriptReady: true },
  ];

  const assignments = [
    { id: 'asg_01', title: 'Double-Slit Diffraction Numerical Set', course: 'PHYS-301', classSection: 'PH-2026-A', dueDate: '2026-12-28', totalMarks: 50, submitted: 31, totalStudents: 36, status: 'Open' },
    { id: 'asg_02', title: 'Implement Vector Clock Event Logger', course: 'CS-240', classSection: 'CS-2026-A', dueDate: '2026-12-26', totalMarks: 100, submitted: 39, totalStudents: 44, status: 'Open' },
    { id: 'asg_03', title: 'Gene Expression Comparative Essay', course: 'BIO-215', classSection: 'BIO-2026-A', dueDate: '2026-12-24', totalMarks: 40, submitted: 38, totalStudents: 38, status: 'Grading' },
    { id: 'asg_04', title: 'SVD Image Compression Notebook', course: 'MATH-220', classSection: 'MA-2026-A', dueDate: '2026-12-20', totalMarks: 60, submitted: 29, totalStudents: 31, status: 'Completed' },
  ];

  const homework = [
    { id: 'hw_01', title: 'Chapter 6 Problems 1–12', subject: 'Physics', classSection: 'PH-2026-A', dueDate: '2026-12-23', completed: 28, total: 36, status: 'Assigned' },
    { id: 'hw_02', title: 'Read Raft Section 5.1–5.4', subject: 'Computer Science', classSection: 'CS-2026-A', dueDate: '2026-12-24', completed: 34, total: 44, status: 'Assigned' },
    { id: 'hw_03', title: 'Mitosis Phase Sketch Sheet', subject: 'Biological Sciences', classSection: 'BIO-2026-A', dueDate: '2026-12-22', completed: 36, total: 38, status: 'Reviewing' },
  ];

  const exams = [
    { id: 'exm_01', title: 'Mid-Term: Quantum Mechanics', course: 'PHYS-301', date: '2027-01-08', durationMin: 120, totalMarks: 100, venue: 'Hall A / Online', mode: 'Hybrid', status: 'Scheduled' },
    { id: 'exm_02', title: 'Final Practical: Distributed Systems', course: 'CS-240', date: '2027-01-12', durationMin: 90, totalMarks: 100, venue: 'Online Exam Portal', mode: 'Online', status: 'Scheduled' },
    { id: 'exm_03', title: 'Unit Assessment: Molecular Genetics', course: 'BIO-215', date: '2026-12-12', durationMin: 60, totalMarks: 50, venue: 'Franklin Wing 310', mode: 'In-Person', status: 'Completed' },
    { id: 'exm_04', title: 'Quiz 3: Eigenvalue Applications', course: 'MATH-220', date: '2026-12-15', durationMin: 45, totalMarks: 30, venue: 'Online Exam Portal', mode: 'Online', status: 'Published' },
  ];

  const questions = [
    { id: 'q_01', subject: 'Physics', topic: 'Wave Optics', difficulty: 'Medium', type: 'MCQ', marks: 2, prompt: 'When monochromatic light passes through a narrower single slit, how does the width of the central diffraction maximum change?', options: ['It increases', 'It decreases', 'It stays identical', 'It splits into two equal peaks'], answer: 'It increases' },
    { id: 'q_02', subject: 'Computer Science', topic: 'Consensus', difficulty: 'Hard', type: 'MCQ', marks: 2, prompt: 'In Raft consensus, which condition guarantees that a newly elected leader holds all committed log entries?', options: ['Election restriction based on log completeness', 'Random TCP port assignment', 'Clock synchronization via NTP', 'Lowest numeric node identifier'], answer: 'Election restriction based on log completeness' },
    { id: 'q_03', subject: 'Biological Sciences', topic: 'Genetics', difficulty: 'Easy', type: 'MCQ', marks: 2, prompt: 'Which enzyme synthesizes the new DNA strand by adding nucleotides to the 3′ hydroxyl end?', options: ['DNA Polymerase', 'RNA Helicase', 'Topoisomerase', 'Peptidyl Transferase'], answer: 'DNA Polymerase' },
    { id: 'q_04', subject: 'Mathematics', topic: 'Linear Algebra', difficulty: 'Medium', type: 'MCQ', marks: 2, prompt: 'What is the determinant of an orthogonal matrix Q?', options: ['+1 or -1', 'Always 0', 'Always 2', 'Equal to its trace'], answer: '+1 or -1' },
    { id: 'q_05', subject: 'Physics', topic: 'Quantum Mechanics', difficulty: 'Hard', type: 'Short Answer', marks: 5, prompt: 'State the Heisenberg uncertainty principle for position and momentum and explain why it prevents an electron from resting strictly stationary in a finite box.', options: [], answer: 'Δx·Δp ≥ ħ/2; confining Δx tightly forces large momentum spread Δp.' },
  ];

  const results = [
    { id: 'res_01', studentName: 'Aarav Patel', rollNo: 'MRD-26-001', course: 'PHYS-301', exam: 'Unit Test 2', score: 94, maxScore: 100, grade: 'A+', gpaPoints: 4.0, status: 'Published' },
    { id: 'res_02', studentName: 'Sophia Chen', rollNo: 'MRD-26-002', course: 'PHYS-301', exam: 'Unit Test 2', score: 97, maxScore: 100, grade: 'A+', gpaPoints: 4.0, status: 'Published' },
    { id: 'res_03', studentName: 'Liam O’Connor', rollNo: 'MRD-26-003', course: 'CS-240', exam: 'Unit Test 2', score: 62, maxScore: 100, grade: 'C', gpaPoints: 2.3, status: 'Review' },
    { id: 'res_04', studentName: 'Zara Al-Mansoor', rollNo: 'MRD-26-004', course: 'BIO-215', exam: 'Unit Test 2', score: 89, maxScore: 100, grade: 'A', gpaPoints: 3.7, status: 'Published' },
    { id: 'res_05', studentName: 'Noah Takahashi', rollNo: 'MRD-26-005', course: 'MATH-220', exam: 'Quiz 3', score: 78, maxScore: 100, grade: 'B', gpaPoints: 3.1, status: 'Published' },
    { id: 'res_06', studentName: 'Maya Deshmukh', rollNo: 'MRD-26-006', course: 'EE-310', exam: 'Lab Exam', score: 92, maxScore: 100, grade: 'A+', gpaPoints: 3.9, status: 'Published' },
  ];

  const attendance = [
    { id: 'att_01', date: '2026-12-22', classSection: 'CS-2026-A', studentName: 'Aarav Patel', rollNo: 'MRD-26-001', status: 'Present', markedBy: 'Dr. David Kim' },
    { id: 'att_02', date: '2026-12-22', classSection: 'CS-2026-A', studentName: 'Liam O’Connor', rollNo: 'MRD-26-003', status: 'Absent', markedBy: 'Dr. David Kim' },
    { id: 'att_03', date: '2026-12-22', classSection: 'PH-2026-A', studentName: 'Sophia Chen', rollNo: 'MRD-26-002', status: 'Present', markedBy: 'Prof. Elena Rostova' },
    { id: 'att_04', date: '2026-12-22', classSection: 'BIO-2026-B', studentName: 'Zara Al-Mansoor', rollNo: 'MRD-26-004', status: 'Late', markedBy: 'Dr. Priya Nair' },
    { id: 'att_05', date: '2026-12-22', classSection: 'MA-2026-A', studentName: 'Noah Takahashi', rollNo: 'MRD-26-005', status: 'Present', markedBy: 'Prof. Julian Mercer' },
    { id: 'att_06', date: '2026-12-22', classSection: 'EE-2026-A', studentName: 'Maya Deshmukh', rollNo: 'MRD-26-006', status: 'Present', markedBy: 'Dr. Hannah Brooks' },
  ];

  const timetable = [
    { id: 'tt_01', day: 'Monday', time: '09:00 – 10:15', subject: 'Quantum Mechanics', classSection: 'PH-2026-A', faculty: 'Prof. Elena Rostova', room: 'Maxwell 102' },
    { id: 'tt_02', day: 'Monday', time: '10:30 – 11:45', subject: 'Distributed Algorithms', classSection: 'CS-2026-A', faculty: 'Dr. David Kim', room: 'Turing 204' },
    { id: 'tt_03', day: 'Tuesday', time: '09:00 – 10:15', subject: 'Molecular Genetics', classSection: 'BIO-2026-A', faculty: 'Dr. Priya Nair', room: 'Franklin 310' },
    { id: 'tt_04', day: 'Tuesday', time: '13:00 – 14:15', subject: 'Linear Algebra', classSection: 'MA-2026-A', faculty: 'Prof. Julian Mercer', room: 'Euler 114' },
    { id: 'tt_05', day: 'Wednesday', time: '11:00 – 12:15', subject: 'Digital Signal Processing', classSection: 'EE-2026-A', faculty: 'Dr. Hannah Brooks', room: 'Tesla 405' },
    { id: 'tt_06', day: 'Thursday', time: '14:30 – 15:45', subject: 'Applied Machine Learning', classSection: 'CS-2026-B', faculty: 'Prof. Omar Farooq', room: 'Turing 208' },
    { id: 'tt_07', day: 'Friday', time: '09:30 – 11:00', subject: 'Physics Optics Lab', classSection: 'PH-2026-A', faculty: 'Prof. Elena Rostova', room: 'Optics Lab B' },
  ];

  const liveClasses = [
    { id: 'live_01', title: 'Quantum Tunneling Live Problem Solving', course: 'PHYS-301', host: 'Prof. Elena Rostova', scheduledAt: 'Today · 14:00', participants: 34, status: 'Live' },
    { id: 'live_02', title: 'Distributed Consensus Architecture Review', course: 'CS-240', host: 'Dr. David Kim', scheduledAt: 'Today · 16:30', participants: 41, status: 'Upcoming' },
    { id: 'live_03', title: 'CRISPR Lab Prep Session', course: 'BIO-215', host: 'Dr. Priya Nair', scheduledAt: 'Tomorrow · 10:00', participants: 28, status: 'Scheduled' },
  ];

  const fees = [
    { id: 'fee_01', invoiceNo: 'INV-2026-4012', studentName: 'Aarav Patel', classSection: 'CS-2026-A', category: 'Tuition — Fall 2026', amount: 4250, paid: 4250, dueDate: '2026-10-15', status: 'Paid' },
    { id: 'fee_02', invoiceNo: 'INV-2026-4013', studentName: 'Sophia Chen', classSection: 'PH-2026-A', category: 'Tuition — Fall 2026', amount: 4250, paid: 4250, dueDate: '2026-10-15', status: 'Paid' },
    { id: 'fee_03', invoiceNo: 'INV-2026-4014', studentName: 'Liam O’Connor', classSection: 'CS-2026-A', category: 'Tuition + Hostel Fee', amount: 5850, paid: 2000, dueDate: '2026-11-01', status: 'Overdue' },
    { id: 'fee_04', invoiceNo: 'INV-2026-4015', studentName: 'Noah Takahashi', classSection: 'MA-2026-A', category: 'Tuition — Fall 2026', amount: 4250, paid: 2500, dueDate: '2026-12-30', status: 'Partial' },
    { id: 'fee_05', invoiceNo: 'INV-2026-4016', studentName: 'Ethan Morales', classSection: 'PH-2026-B', category: 'Laboratory & Exam Fee', amount: 1120, paid: 0, dueDate: '2026-12-01', status: 'Overdue' },
    { id: 'fee_06', invoiceNo: 'INV-2026-4017', studentName: 'Amara Okafor', classSection: 'BIO-2026-A', category: 'Tuition — Fall 2026', amount: 4250, paid: 4250, dueDate: '2026-10-15', status: 'Paid' },
  ];

  const libraryBooks = [
    { id: 'lib_01', isbn: '978-0-134-68599-1', title: 'Introduction to Quantum Mechanics', author: 'David J. Griffiths', category: 'Physics', copies: 14, available: 6, status: 'Available' },
    { id: 'lib_02', isbn: '978-1-491-95035-7', title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', category: 'Computer Science', copies: 18, available: 3, status: 'Low Stock' },
    { id: 'lib_03', isbn: '978-0-321-77565-8', title: 'Molecular Biology of the Cell', author: 'Bruce Alberts', category: 'Biology', copies: 12, available: 8, status: 'Available' },
    { id: 'lib_04', isbn: '978-0-980-23277-6', title: 'Introduction to Linear Algebra', author: 'Gilbert Strang', category: 'Mathematics', copies: 20, available: 11, status: 'Available' },
  ];

  const transportRoutes = [
    { id: 'trn_01', routeCode: 'RT-01', name: 'North Harbor Express', vehicle: 'Bus #14 (EV)', driver: 'Robert Hayes', stops: 8, students: 42, departure: '07:15 AM', status: 'On Time' },
    { id: 'trn_02', routeCode: 'RT-02', name: 'Westbridge Corridor', vehicle: 'Bus #09 (EV)', driver: 'Sandra Lopez', stops: 11, students: 38, departure: '07:05 AM', status: 'On Time' },
    { id: 'trn_03', routeCode: 'RT-03', name: 'Riverside Campus Loop', vehicle: 'Shuttle #04', driver: 'James Bennett', stops: 6, students: 29, departure: '07:30 AM', status: 'Delayed 6m' },
  ];

  const hostelRooms = [
    { id: 'hst_01', building: 'Atrium Hall North', roomNo: 'N-204', type: 'Double Sharing', occupants: 'Aarav Patel, Lucas Lindholm', capacity: 2, filled: 2, feePerSem: 1600, status: 'Occupied' },
    { id: 'hst_02', building: 'Atrium Hall North', roomNo: 'N-211', type: 'Single Suite', occupants: 'Sophia Chen', capacity: 1, filled: 1, feePerSem: 2200, status: 'Occupied' },
    { id: 'hst_03', building: 'Horizon Residence', roomNo: 'H-108', type: 'Double Sharing', occupants: 'Maya Deshmukh', capacity: 2, filled: 1, feePerSem: 1550, status: 'Partial' },
    { id: 'hst_04', building: 'Horizon Residence', roomNo: 'H-112', type: 'Double Sharing', occupants: 'Unassigned', capacity: 2, filled: 0, feePerSem: 1550, status: 'Vacant' },
  ];

  const certificates = [
    { id: 'crt_01', certNo: 'SCH-2026-8841', recipient: 'Sophia Chen', title: 'Dean’s Honor Roll — Academic Excellence', issueDate: '2026-12-10', category: 'Honor Roll', status: 'Issued' },
    { id: 'crt_02', certNo: 'SCH-2026-8842', recipient: 'Aarav Patel', title: 'Distributed Systems Capstone Distinction', issueDate: '2026-12-14', category: 'Completion', status: 'Issued' },
    { id: 'crt_03', certNo: 'SCH-2026-8843', recipient: 'Amara Okafor', title: 'Bioinformatics Research Fellowship', issueDate: '2026-12-16', category: 'Fellowship', status: 'Issued' },
  ];

  const events = [
    { id: 'evt_01', title: 'Winter Research Symposium', date: '2027-01-18', category: 'Academic', venue: 'Main Auditorium', attendees: 420, organizer: 'Academic Affairs', status: 'Published' },
    { id: 'evt_02', title: 'Applied AI & RAG Workshop', date: '2026-12-29', category: 'Workshop', venue: 'Turing Hall 204', attendees: 95, organizer: 'CS Department', status: 'Published' },
    { id: 'evt_03', title: 'Annual Parent-Faculty Consultation', date: '2027-01-24', category: 'Community', venue: 'Campus Atrium', attendees: 310, organizer: 'Administration', status: 'Planned' },
    { id: 'evt_04', title: 'Inter-University Robotics Qualifier', date: '2027-02-06', category: 'Competition', venue: 'Tesla Innovation Lab', attendees: 180, organizer: 'EE Department', status: 'Published' },
  ];

  const supportTickets = [
    { id: 'sup_01', studentName: 'Liam O’Connor', category: 'Academic Counseling', priority: 'High', counselor: 'Dr. Claire Bennett', updatedAt: '2026-12-21', subject: 'Study plan review after midterm drop', status: 'Open' },
    { id: 'sup_02', studentName: 'Ethan Morales', category: 'Financial Aid', priority: 'Medium', counselor: 'Marcus Sterling', updatedAt: '2026-12-20', subject: 'Installment plan extension request', status: 'In Review' },
    { id: 'sup_03', studentName: 'Chloe Dubois', category: 'Course Advising', priority: 'Low', counselor: 'Prof. Omar Farooq', updatedAt: '2026-12-18', subject: 'Spring elective prerequisite guidance', status: 'Resolved' },
  ];

  const notifications = [
    { id: 'ntf_01', title: 'Fall 2026 Mid-Term Timetable Published', body: 'Examinations begin January 8. Rooms and online proctoring links are now assigned.', category: 'Academic', audience: 'All', createdAt: '2026-12-22T03:00:00.000Z', read: false },
    { id: 'ntf_02', title: 'Attendance Alert: 2 Students Below 75%', body: 'AI risk screening flagged Liam O’Connor and Ethan Morales for proactive counseling.', category: 'Advisory', audience: 'Leadership', createdAt: '2026-12-21T16:15:00.000Z', read: false },
    { id: 'ntf_03', title: 'New Physics Lecture Notes Indexed in RAG', body: 'Schrödinger Equation Lecture Deck is now searchable via the AI Knowledge Assistant.', category: 'Knowledge Base', audience: 'All', createdAt: '2026-12-20T11:30:00.000Z', read: true },
  ];

  const discussions = [
    { id: 'dsc_01', title: 'Intuition behind Raft leader lease vs. quorum reads', author: 'Aarav Patel', role: 'Student', category: 'CS-240', replies: 7, lastActivity: '2026-12-22', body: 'When serving stale-safe reads from a leader without a log round-trip, how strictly must we bound clock drift across replicas?' },
    { id: 'dsc_02', title: 'Lab Safety Briefing for Wave Optics Interference Bench', author: 'Prof. Elena Rostova', role: 'Teacher', category: 'PHYS-301', replies: 12, lastActivity: '2026-12-21', body: 'Please review laser class alignment checklists before Friday morning lab slots.' },
    { id: 'dsc_03', title: 'Recommended reading before CRISPR seminar', author: 'Dr. Priya Nair', role: 'Teacher', category: 'BIO-215', replies: 4, lastActivity: '2026-12-19', body: 'I uploaded the revised cellular signaling primer into the RAG Knowledge Base so you can query key definitions.' },
  ];

  const messages = [
    { id: 'msg_01', channelId: 'general', senderId: 'usr_principal', senderName: 'Dr. Aris Thorne', senderRole: 'principal', text: 'Welcome to the Winter term planning channel. Please finalize your syllabus milestones before Friday.', createdAt: '2026-12-21T09:15:00.000Z' },
    { id: 'msg_02', channelId: 'general', senderId: 'usr_teacher', senderName: 'Prof. Elena Rostova', senderRole: 'teacher', text: 'Quantum Mechanics Units 1–2 and the optics prism lab notes are uploaded and indexed in the RAG Assistant.', createdAt: '2026-12-21T09:42:00.000Z' },
    { id: 'msg_03', channelId: 'physics-301', senderId: 'usr_student', senderName: 'Aarav Patel', senderRole: 'student', text: 'Professor, will the double-slit numerical set allow symbolic approximations for small angles?', createdAt: '2026-12-22T02:10:00.000Z' },
    { id: 'msg_04', channelId: 'physics-301', senderId: 'usr_teacher', senderName: 'Prof. Elena Rostova', senderRole: 'teacher', text: 'Yes, sin(θ) ≈ tan(θ) ≈ θ is encouraged when L ≫ d and θ < 10°. State the assumption clearly.', createdAt: '2026-12-22T02:24:00.000Z' },
  ];

  const leaderboard = [
    { id: 'ldr_01', studentName: 'Sophia Chen', department: 'Physics', xp: 4820, streakDays: 24, badges: 14, rank: 1 },
    { id: 'ldr_02', studentName: 'Amara Okafor', department: 'Biological Sciences', xp: 4610, streakDays: 19, badges: 12, rank: 2 },
    { id: 'ldr_03', studentName: 'Aarav Patel', department: 'Computer Science', xp: 4490, streakDays: 21, badges: 11, rank: 3 },
    { id: 'ldr_04', studentName: 'Maya Deshmukh', department: 'Electrical Engineering', xp: 4180, streakDays: 15, badges: 10, rank: 4 },
    { id: 'ldr_05', studentName: 'Zara Al-Mansoor', department: 'Biological Sciences', xp: 3940, streakDays: 12, badges: 9, rank: 5 },
  ];

  const guardians = [
    { id: 'grd_01', guardianName: 'Rajesh Patel', studentName: 'Aarav Patel', classSection: 'CS-2026-A', email: 'r.patel@family.example', phone: '+1 617-555-0114', lastCheckIn: '2026-12-19', alertsEnabled: true },
    { id: 'grd_02', guardianName: 'Claire O’Connor', studentName: 'Liam O’Connor', classSection: 'CS-2026-A', email: 'c.oconnor@family.example', phone: '+1 617-555-0142', lastCheckIn: '2026-12-21', alertsEnabled: true },
    { id: 'grd_03', guardianName: 'Wei Chen', studentName: 'Sophia Chen', classSection: 'PH-2026-A', email: 'w.chen@family.example', phone: '+1 617-555-0128', lastCheckIn: '2026-12-15', alertsEnabled: true },
  ];

  const settings = [
    {
      id: 'set_primary',
      institutionName: 'Meridian Institute of Technology',
      academicYear: '2026–2027',
      currentTerm: 'Winter Semester',
      timezone: 'America/New_York',
      minAttendancePercent: 75,
      gradingScale: '4.0 GPA Scale',
      ragChunkSize: 700,
      ragOverlap: 120,
      allowStudentVoiceTutor: true,
      enableParentPortal: true,
      enforceMfaForAdmins: true,
      updatedAt: now,
    },
  ];

  // Pre-seed two institutional RAG knowledge documents with clean chunks
  const handbookText = `Meridian Institute Academic Integrity and Attendance Policy (2026–2027).

All undergraduate scholars are expected to maintain a minimum attendance rate of 75% per enrolled course in order to sit for final examinations without academic review. Students falling between 65% and 74% must meet with their assigned faculty advisor and submit an academic recovery plan signed by the Dean of Academic Affairs.

Examination Grading Policy: Course evaluations combine continuous assignments (30%), mid-term assessment (25%), laboratory or practical deliverables (15%), and final examination (30%). Letter grades follow the 4.0 scale: A+ (93–100, 4.0), A (88–92, 3.7), B+ (82–87, 3.3), B (75–81, 3.0), C (60–74, 2.3), and F (below 60, 0.0).

AI Assisted Learning Guidelines: Students may use the Scholaris AI Tutor and RAG Knowledge Assistant for conceptual explanation, study notes, and practice quizzes. Direct submission of unedited AI-generated assessment text without citation is prohibited under Section 4.2 of the Honor Code.`;

  const physicsText = `PHYS-301 Quantum Mechanics & Wave Optics — Lecture Notes Summary.

Wave-Particle Duality and de Broglie Wavelength: Every moving particle exhibits wave characteristics with wavelength lambda = h / p, where h is Planck's constant (6.626 × 10^-34 J·s) and p = mv is relativistic momentum.

Heisenberg Uncertainty Principle: The standard deviations of simultaneously measured position and momentum satisfy Δx · Δp ≥ ħ / 2. Tightly localizing a quantum particle inside a potential well increases its kinetic energy and minimum zero-point momentum.

Single-Slit and Double-Slit Interference: In Young's double-slit apparatus with slit separation d and screen distance L (where L >> d), constructive interference bright fringes occur at y_m = m · lambda · L / d for integer m. Narrowing a single slit widens the central diffraction maximum because the angular half-width satisfies sin(θ) = lambda / a.`;

  const ragDocuments = [
    {
      id: 'rag_doc_01',
      institutionId: inst1,
      title: 'Academic Policy & Attendance Handbook 2026–27',
      fileName: 'meridian_academic_handbook.md',
      category: 'Policy Handbook',
      subject: 'Administration',
      mimeType: 'text/markdown',
      sizeBytes: handbookText.length,
      allowedRoles: ['admin', 'principal', 'teacher', 'student'],
      uploadedBy: 'usr_principal',
      uploadedByName: 'Dr. Aris Thorne',
      chunkCount: chunkText(handbookText).length,
      embeddingModel: 'gemini-embedding-2',
      status: 'indexed',
      summary: 'Minimum 75% attendance requirement, 4.0 grading weightage breakdown, and AI usage Honor Code guidelines.',
      createdAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'rag_doc_02',
      institutionId: inst1,
      title: 'PHYS-301 Wave Optics & Quantum Foundations',
      fileName: 'phys301_quantum_notes.md',
      category: 'Lecture Notes',
      subject: 'Physics',
      mimeType: 'text/markdown',
      sizeBytes: physicsText.length,
      allowedRoles: ['admin', 'principal', 'teacher', 'student'],
      uploadedBy: 'usr_teacher',
      uploadedByName: 'Prof. Elena Rostova',
      chunkCount: chunkText(physicsText).length,
      embeddingModel: 'gemini-embedding-2',
      status: 'indexed',
      summary: 'de Broglie wavelength, Heisenberg uncertainty relation, and double-slit interference fringe derivations.',
      createdAt: '2026-12-18T14:20:00.000Z',
    },
  ];

  const ragChunks = [
    ...chunkText(handbookText).map((c) => ({
      id: `rag_chk_01_${c.chunkIndex}`,
      documentId: 'rag_doc_01',
      institutionId: inst1,
      documentTitle: ragDocuments[0].title,
      subject: 'Administration',
      allowedRoles: ragDocuments[0].allowedRoles,
      ...c,
      embedding: [],
      createdAt: '2026-12-10T10:00:00.000Z',
    })),
    ...chunkText(physicsText).map((c) => ({
      id: `rag_chk_02_${c.chunkIndex}`,
      documentId: 'rag_doc_02',
      institutionId: inst1,
      documentTitle: ragDocuments[1].title,
      subject: 'Physics',
      allowedRoles: ragDocuments[1].allowedRoles,
      ...c,
      embedding: [],
      createdAt: '2026-12-18T14:20:00.000Z',
    })),
  ];

  const auditLogs = [
    { id: 'aud_01', institutionId: inst1, actorId: 'usr_principal', actorName: 'Dr. Aris Thorne', actorRole: 'principal', action: 'rag.document.indexed', resource: 'rag_documents', resourceId: 'rag_doc_01', severity: 'info', metadata: { title: 'Academic Policy & Attendance Handbook 2026–27' }, createdAt: '2026-12-10T10:00:00.000Z' },
    { id: 'aud_02', institutionId: inst1, actorId: 'usr_teacher', actorName: 'Prof. Elena Rostova', actorRole: 'teacher', action: 'assessment.results.published', resource: 'results', resourceId: 'res_01', severity: 'info', metadata: { course: 'PHYS-301', count: 36 }, createdAt: '2026-12-18T15:10:00.000Z' },
    { id: 'aud_03', institutionId: inst1, actorId: 'usr_admin', actorName: 'Marcus Sterling', actorRole: 'admin', action: 'security.policy.updated', resource: 'settings', resourceId: 'set_primary', severity: 'warning', metadata: { change: 'Enforced MFA requirement for administrative roles' }, createdAt: '2026-12-20T08:45:00.000Z' },
    { id: 'aud_04', institutionId: inst1, actorId: 'usr_super', actorName: 'Eleanor Vance', actorRole: 'super_admin', action: 'tenant.provisioned', resource: 'institutions', resourceId: inst2, severity: 'info', metadata: { institution: 'Oakridge International Academy' }, createdAt: '2025-01-20T09:30:00.000Z' },
  ];

  const oakridge = buildOakridgeSeed(now);

  return {
    institutions,
    users,
    ragDocuments: [...ragDocuments, ...oakridge.ragDocuments],
    ragChunks: [...ragChunks, ...oakridge.ragChunks],
    auditLogs,
    entities: [
      ...makeEntities('students', students),
      ...makeEntities('teachers', teachers),
      ...makeEntities('departments', departments),
      ...makeEntities('classes', classes),
      ...makeEntities('subjects', subjects),
      ...makeEntities('courses', courses),
      ...makeEntities('curriculum', curriculum),
      ...makeEntities('materials', materials),
      ...makeEntities('videos', videos),
      ...makeEntities('assignments', assignments),
      ...makeEntities('homework', homework),
      ...makeEntities('exams', exams),
      ...makeEntities('questions', questions),
      ...makeEntities('results', results),
      ...makeEntities('attendance', attendance),
      ...makeEntities('timetable', timetable),
      ...makeEntities('liveClasses', liveClasses),
      ...makeEntities('fees', fees),
      ...makeEntities('library', libraryBooks),
      ...makeEntities('transport', transportRoutes),
      ...makeEntities('hostel', hostelRooms),
      ...makeEntities('certificates', certificates),
      ...makeEntities('events', events),
      ...makeEntities('support', supportTickets),
      ...makeEntities('notifications', notifications),
      ...makeEntities('discussions', discussions),
      ...makeEntities('messages', messages),
      ...makeEntities('leaderboard', leaderboard),
      ...makeEntities('guardians', guardians),
      ...makeEntities('settings', settings),
      ...oakridge.entities,
    ],
  };
}
