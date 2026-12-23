import { EntityCrudPage } from '../components/ui/EntityCrudPage';
import { StatusText } from '../components/ui/PageHeader';
import { formatCurrency } from '../lib/permissions';

const summaryCard = (label: string, value: string, detail?: string) => (
  <div key={label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
    <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-1 font-display text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">{value}</p>
    {detail && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{detail}</p>}
  </div>
);

export const InstitutionsModule = () => (
  <EntityCrudPage
    collection="institutions"
    endpoint="/api/institutions"
    title="Institution Management"
    meta="Multi-Tenant SaaS Registry"
    description="Provision, monitor, and govern independent schools, colleges, and university tenants across Scholaris."
    addLabel="Provision Institution"
    statusFilterOptions={['active', 'trial', 'suspended']}
    columns={[
      { key: 'code', label: 'Code', mono: true },
      { key: 'name', label: 'Institution' },
      { key: 'type', label: 'Type' },
      { key: 'city', label: 'City' },
      { key: 'plan', label: 'Tier' },
      { key: 'activeStudents', label: 'Students', align: 'right', mono: true },
      { key: 'facultyCount', label: 'Faculty', align: 'right', mono: true },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'name', label: 'Institution Name', type: 'text', required: true },
      { name: 'code', label: 'Tenant Code', type: 'text', required: true, placeholder: 'OXF-2026' },
      { name: 'type', label: 'Type', type: 'select', defaultValue: 'university', options: [{ label: 'University', value: 'university' }, { label: 'College', value: 'college' }, { label: 'K–12 School', value: 'k12' }, { label: 'Academy', value: 'academy' }] },
      { name: 'plan', label: 'Plan Tier', type: 'select', defaultValue: 'enterprise', options: [{ label: 'Enterprise', value: 'enterprise' }, { label: 'Growth', value: 'growth' }, { label: 'Starter', value: 'starter' }] },
      { name: 'city', label: 'City', type: 'text' },
      { name: 'country', label: 'Country', type: 'text' },
      { name: 'studentCapacity', label: 'Student Capacity', type: 'number', defaultValue: 2000 },
      { name: 'domain', label: 'Domain', type: 'text', placeholder: 'campus.edu' },
    ]}
  />
);

export const StudentsModule = () => (
  <EntityCrudPage
    collection="students"
    title="Student Management"
    meta="Enrollment & Directory"
    description="Manage student profiles, guardians, attendance compliance, GPA records, fee standing, and academic risk levels."
    addLabel="Enroll Student"
    statusFilterOptions={['Active', 'Low', 'Medium', 'High']}
    summaryStrip={(rows) => {
      const avgAtt = rows.length ? (rows.reduce((a, r) => a + Number(r.attendance || 0), 0) / rows.length).toFixed(1) : '0';
      const highRisk = rows.filter((r) => r.riskLevel === 'High').length;
      const overdue = rows.filter((r) => r.feeStatus === 'Overdue').length;
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {summaryCard('Total Students', String(rows.length), 'Active roster')}
          {summaryCard('Average Attendance', `${avgAtt}%`, 'Policy threshold 75%')}
          {summaryCard('Flagged High Risk', String(highRisk), `${overdue} overdue fee invoices`)}
        </div>
      );
    }}
    columns={[
      { key: 'rollNo', label: 'Roll No', mono: true },
      { key: 'name', label: 'Student Name' },
      { key: 'department', label: 'Department' },
      { key: 'classSection', label: 'Section', mono: true },
      { key: 'attendance', label: 'Attendance', align: 'right', mono: true, render: (r) => `${r.attendance}%` },
      { key: 'gpa', label: 'GPA', align: 'right', mono: true },
      { key: 'feeStatus', label: 'Fees', render: (r) => <StatusText value={String(r.feeStatus)} /> },
      { key: 'riskLevel', label: 'Risk', render: (r) => <StatusText value={String(r.riskLevel)} /> },
    ]}
    fields={[
      { name: 'rollNo', label: 'Roll Number', type: 'text', required: true, placeholder: 'MRD-26-011' },
      { name: 'name', label: 'Full Name', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true, defaultValue: 'Computer Science' },
      { name: 'classSection', label: 'Class & Section', type: 'text', required: true, defaultValue: 'CS-2026-A' },
      { name: 'guardian', label: 'Parent / Guardian', type: 'text' },
      { name: 'phone', label: 'Phone', type: 'text' },
      { name: 'attendance', label: 'Attendance %', type: 'number', defaultValue: 95 },
      { name: 'gpa', label: 'GPA (4.0)', type: 'number', defaultValue: 3.5 },
      { name: 'feeStatus', label: 'Fee Status', type: 'select', defaultValue: 'Paid', options: [{ label: 'Paid', value: 'Paid' }, { label: 'Partial', value: 'Partial' }, { label: 'Overdue', value: 'Overdue' }] },
      { name: 'riskLevel', label: 'Risk Level', type: 'select', defaultValue: 'Low', options: [{ label: 'Low', value: 'Low' }, { label: 'Medium', value: 'Medium' }, { label: 'High', value: 'High' }] },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Active', options: [{ label: 'Active', value: 'Active' }, { label: 'Inactive', value: 'Inactive' }] },
    ]}
  />
);

export const TeachersModule = () => (
  <EntityCrudPage
    collection="teachers"
    title="Teacher & Staff Management"
    meta="Faculty Operations"
    description="Track faculty profiles, departmental allocations, weekly teaching loads, assigned classes, and evaluation ratings."
    addLabel="Add Faculty"
    statusFilterOptions={['Active']}
    columns={[
      { key: 'employeeId', label: 'ID', mono: true },
      { key: 'name', label: 'Faculty Member' },
      { key: 'department', label: 'Department' },
      { key: 'designation', label: 'Designation' },
      { key: 'subjects', label: 'Subjects' },
      { key: 'workloadHrs', label: 'Hrs/Wk', align: 'right', mono: true },
      { key: 'rating', label: 'Rating', align: 'right', mono: true },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'employeeId', label: 'Employee ID', type: 'text', required: true, placeholder: 'FAC-150' },
      { name: 'name', label: 'Full Name', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'designation', label: 'Designation', type: 'text', required: true },
      { name: 'subjects', label: 'Assigned Subjects', type: 'text' },
      { name: 'classes', label: 'Classes Count', type: 'number', defaultValue: 4 },
      { name: 'workloadHrs', label: 'Weekly Hours', type: 'number', defaultValue: 18 },
      { name: 'rating', label: 'Evaluation Rating', type: 'number', defaultValue: 4.7 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Active', options: [{ label: 'Active', value: 'Active' }, { label: 'On Leave', value: 'On Leave' }] },
    ]}
  />
);

export const DepartmentsModule = () => (
  <EntityCrudPage
    collection="departments"
    title="Department Management"
    description="Academic departments, faculty leadership, student headcounts, average GPA, and operational budgets."
    addLabel="Add Department"
    columns={[
      { key: 'code', label: 'Code', mono: true },
      { key: 'name', label: 'Department' },
      { key: 'head', label: 'Department Head' },
      { key: 'facultyCount', label: 'Faculty', align: 'right', mono: true },
      { key: 'studentCount', label: 'Students', align: 'right', mono: true },
      { key: 'avgGpa', label: 'Mean GPA', align: 'right', mono: true },
      { key: 'budget', label: 'Budget', align: 'right', mono: true },
    ]}
    fields={[
      { name: 'code', label: 'Code', type: 'text', required: true },
      { name: 'name', label: 'Department Name', type: 'text', required: true },
      { name: 'head', label: 'Head of Department', type: 'text', required: true },
      { name: 'facultyCount', label: 'Faculty Count', type: 'number', defaultValue: 20 },
      { name: 'studentCount', label: 'Student Count', type: 'number', defaultValue: 400 },
      { name: 'avgGpa', label: 'Mean GPA', type: 'number', defaultValue: 3.5 },
      { name: 'budget', label: 'Annual Budget', type: 'text', defaultValue: '$900K' },
    ]}
  />
);

export const ClassesModule = () => (
  <EntityCrudPage
    collection="classes"
    title="Class & Section Management"
    description="Cohorts, assigned faculty advisors, rooms, capacity utilization, and section attendance metrics."
    addLabel="Add Section"
    columns={[
      { key: 'name', label: 'Section', mono: true },
      { key: 'department', label: 'Department' },
      { key: 'semester', label: 'Semester' },
      { key: 'advisor', label: 'Advisor' },
      { key: 'room', label: 'Room' },
      { key: 'enrolled', label: 'Enrolled', align: 'right', mono: true, render: (r) => `${r.enrolled} / ${r.capacity}` },
      { key: 'attendanceRate', label: 'Attendance', align: 'right', mono: true, render: (r) => `${r.attendanceRate}%` },
    ]}
    fields={[
      { name: 'name', label: 'Section Name', type: 'text', required: true, placeholder: 'CS-2026-C' },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'semester', label: 'Semester', type: 'text', defaultValue: 'Winter 2027' },
      { name: 'advisor', label: 'Class Advisor', type: 'text', required: true },
      { name: 'room', label: 'Room', type: 'text' },
      { name: 'enrolled', label: 'Enrolled Students', type: 'number', defaultValue: 30 },
      { name: 'capacity', label: 'Capacity', type: 'number', defaultValue: 45 },
      { name: 'attendanceRate', label: 'Attendance %', type: 'number', defaultValue: 92 },
    ]}
  />
);

export const SubjectsModule = () => (
  <EntityCrudPage
    collection="subjects"
    title="Subject Management"
    description="Core and elective subject catalog with credit weights, weekly hours, and assigned instructors."
    addLabel="Add Subject"
    columns={[
      { key: 'code', label: 'Code', mono: true },
      { key: 'name', label: 'Subject Title' },
      { key: 'department', label: 'Department' },
      { key: 'faculty', label: 'Faculty' },
      { key: 'credits', label: 'Credits', align: 'right', mono: true },
      { key: 'weeklyHours', label: 'Hrs/Wk', align: 'right', mono: true },
      { key: 'status', label: 'Type' },
    ]}
    fields={[
      { name: 'code', label: 'Subject Code', type: 'text', required: true },
      { name: 'name', label: 'Subject Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'faculty', label: 'Faculty', type: 'text' },
      { name: 'credits', label: 'Credits', type: 'number', defaultValue: 4 },
      { name: 'weeklyHours', label: 'Weekly Hours', type: 'number', defaultValue: 4 },
      { name: 'status', label: 'Classification', type: 'select', defaultValue: 'Core', options: [{ label: 'Core', value: 'Core' }, { label: 'Elective', value: 'Elective' }] },
    ]}
  />
);

export const CurriculumModule = () => (
  <EntityCrudPage
    collection="curriculum"
    title="Curriculum & Syllabus Management"
    description="Structured academic units, topic scopes, instructional hours, and syllabus delivery progress."
    addLabel="Add Unit"
    statusFilterOptions={['Completed', 'In Progress', 'Scheduled']}
    columns={[
      { key: 'subject', label: 'Subject' },
      { key: 'unit', label: 'Unit' },
      { key: 'topics', label: 'Topics Covered' },
      { key: 'hours', label: 'Hours', align: 'right', mono: true },
      { key: 'progress', label: 'Progress', align: 'right', mono: true, render: (r) => `${r.progress}%` },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'subject', label: 'Subject', type: 'text', required: true },
      { name: 'unit', label: 'Unit Name', type: 'text', required: true },
      { name: 'topics', label: 'Topics', type: 'textarea', required: true },
      { name: 'hours', label: 'Allocated Hours', type: 'number', defaultValue: 8 },
      { name: 'progress', label: 'Completion %', type: 'number', defaultValue: 0 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Scheduled', options: [{ label: 'Scheduled', value: 'Scheduled' }, { label: 'In Progress', value: 'In Progress' }, { label: 'Completed', value: 'Completed' }] },
    ]}
  />
);

export const MaterialsModule = () => (
  <EntityCrudPage
    collection="materials"
    title="Learning Material Management"
    description="Centralized lecture slides, PDF sheets, study guides, and lab manuals across departments."
    addLabel="Add Material"
    columns={[
      { key: 'title', label: 'Title' },
      { key: 'subject', label: 'Subject' },
      { key: 'type', label: 'Format' },
      { key: 'size', label: 'Size', mono: true },
      { key: 'uploadedBy', label: 'Author' },
      { key: 'downloads', label: 'Downloads', align: 'right', mono: true },
      { key: 'updatedAt', label: 'Updated', mono: true },
    ]}
    fields={[
      { name: 'title', label: 'Material Title', type: 'text', required: true },
      { name: 'subject', label: 'Subject', type: 'text', required: true },
      { name: 'type', label: 'Format', type: 'select', defaultValue: 'PDF Slides', options: [{ label: 'PDF Slides', value: 'PDF Slides' }, { label: 'Study Guide', value: 'Study Guide' }, { label: 'Workbook', value: 'Workbook' }, { label: 'Reference Notes', value: 'Reference Notes' }] },
      { name: 'size', label: 'Size', type: 'text', defaultValue: '2.4 MB' },
      { name: 'uploadedBy', label: 'Uploaded By', type: 'text' },
      { name: 'downloads', label: 'Downloads', type: 'number', defaultValue: 0 },
    ]}
  />
);

export const AssignmentsModule = () => (
  <EntityCrudPage
    collection="assignments"
    title="Assignment Management"
    meta="Coursework Deliverables"
    description="Publish graded assignments, track submission ratios across cohorts, and monitor due dates."
    addLabel="Create Assignment"
    statusFilterOptions={['Open', 'Grading', 'Completed']}
    columns={[
      { key: 'title', label: 'Assignment Title' },
      { key: 'course', label: 'Course', mono: true },
      { key: 'classSection', label: 'Section', mono: true },
      { key: 'dueDate', label: 'Due Date', mono: true },
      { key: 'totalMarks', label: 'Marks', align: 'right', mono: true },
      { key: 'submitted', label: 'Submitted', align: 'right', mono: true, render: (r) => `${r.submitted}/${r.totalStudents}` },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'course', label: 'Course Code', type: 'text', required: true },
      { name: 'classSection', label: 'Section', type: 'text', required: true },
      { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
      { name: 'totalMarks', label: 'Total Marks', type: 'number', defaultValue: 50 },
      { name: 'submitted', label: 'Submissions', type: 'number', defaultValue: 0 },
      { name: 'totalStudents', label: 'Total Students', type: 'number', defaultValue: 40 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Open', options: [{ label: 'Open', value: 'Open' }, { label: 'Grading', value: 'Grading' }, { label: 'Completed', value: 'Completed' }] },
    ]}
  />
);

export const HomeworkModule = () => (
  <EntityCrudPage
    collection="homework"
    title="Homework Management"
    description="Daily practice exercises, reading assignments, and completion ratios."
    addLabel="Assign Homework"
    statusFilterOptions={['Assigned', 'Reviewing', 'Completed']}
    columns={[
      { key: 'title', label: 'Homework' },
      { key: 'subject', label: 'Subject' },
      { key: 'classSection', label: 'Section', mono: true },
      { key: 'dueDate', label: 'Due Date', mono: true },
      { key: 'completed', label: 'Completed', align: 'right', mono: true, render: (r) => `${r.completed}/${r.total}` },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'title', label: 'Homework Title', type: 'text', required: true },
      { name: 'subject', label: 'Subject', type: 'text', required: true },
      { name: 'classSection', label: 'Section', type: 'text', required: true },
      { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
      { name: 'completed', label: 'Completed Count', type: 'number', defaultValue: 0 },
      { name: 'total', label: 'Class Size', type: 'number', defaultValue: 36 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Assigned', options: [{ label: 'Assigned', value: 'Assigned' }, { label: 'Reviewing', value: 'Reviewing' }, { label: 'Completed', value: 'Completed' }] },
    ]}
  />
);

export const ExamsModule = () => (
  <EntityCrudPage
    collection="exams"
    title="Examination Management"
    description="Schedule mid-terms, finals, practical assessments, and hybrid online exam windows."
    addLabel="Schedule Exam"
    statusFilterOptions={['Scheduled', 'Completed', 'Published']}
    columns={[
      { key: 'title', label: 'Examination' },
      { key: 'course', label: 'Course', mono: true },
      { key: 'date', label: 'Date', mono: true },
      { key: 'durationMin', label: 'Minutes', align: 'right', mono: true },
      { key: 'totalMarks', label: 'Marks', align: 'right', mono: true },
      { key: 'mode', label: 'Mode' },
      { key: 'venue', label: 'Venue' },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'title', label: 'Exam Title', type: 'text', required: true },
      { name: 'course', label: 'Course Code', type: 'text', required: true },
      { name: 'date', label: 'Exam Date', type: 'date', required: true },
      { name: 'durationMin', label: 'Duration (min)', type: 'number', defaultValue: 90 },
      { name: 'totalMarks', label: 'Total Marks', type: 'number', defaultValue: 100 },
      { name: 'mode', label: 'Delivery Mode', type: 'select', defaultValue: 'Hybrid', options: [{ label: 'Hybrid', value: 'Hybrid' }, { label: 'Online', value: 'Online' }, { label: 'In-Person', value: 'In-Person' }] },
      { name: 'venue', label: 'Venue', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Scheduled', options: [{ label: 'Scheduled', value: 'Scheduled' }, { label: 'Completed', value: 'Completed' }, { label: 'Published', value: 'Published' }] },
    ]}
  />
);

export const QuestionBankModule = () => (
  <EntityCrudPage
    collection="questions"
    title="Question Bank"
    description="Curated library of MCQ and analytical questions feeding the Online Examination Portal."
    addLabel="Add Question"
    columns={[
      { key: 'subject', label: 'Subject' },
      { key: 'topic', label: 'Topic' },
      { key: 'type', label: 'Type' },
      { key: 'difficulty', label: 'Difficulty' },
      { key: 'marks', label: 'Marks', align: 'right', mono: true },
      { key: 'prompt', label: 'Question Prompt', render: (r) => <span className="line-clamp-2 max-w-md">{String(r.prompt)}</span> },
    ]}
    fields={[
      { name: 'subject', label: 'Subject', type: 'text', required: true },
      { name: 'topic', label: 'Topic', type: 'text', required: true },
      { name: 'type', label: 'Type', type: 'select', defaultValue: 'Short Answer', options: [{ label: 'MCQ', value: 'MCQ' }, { label: 'Short Answer', value: 'Short Answer' }, { label: 'Long Answer', value: 'Long Answer' }] },
      { name: 'difficulty', label: 'Difficulty', type: 'select', defaultValue: 'Medium', options: [{ label: 'Easy', value: 'Easy' }, { label: 'Medium', value: 'Medium' }, { label: 'Hard', value: 'Hard' }] },
      { name: 'marks', label: 'Marks', type: 'number', defaultValue: 5 },
      { name: 'prompt', label: 'Question Prompt', type: 'textarea', required: true },
      { name: 'answer', label: 'Answer Key', type: 'textarea', required: true },
    ]}
  />
);

export const ResultsModule = () => (
  <EntityCrudPage
    collection="results"
    title="Result & Grade Management"
    description="Published assessment scores, letter grades, and 4.0 GPA point calculations."
    addLabel="Record Result"
    statusFilterOptions={['Published', 'Review']}
    columns={[
      { key: 'rollNo', label: 'Roll No', mono: true },
      { key: 'studentName', label: 'Student' },
      { key: 'course', label: 'Course', mono: true },
      { key: 'exam', label: 'Assessment' },
      { key: 'score', label: 'Score', align: 'right', mono: true, render: (r) => `${r.score}/${r.maxScore}` },
      { key: 'grade', label: 'Grade', align: 'center' },
      { key: 'gpaPoints', label: 'GPA', align: 'right', mono: true },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'rollNo', label: 'Roll No', type: 'text', required: true },
      { name: 'studentName', label: 'Student Name', type: 'text', required: true },
      { name: 'course', label: 'Course Code', type: 'text', required: true },
      { name: 'exam', label: 'Assessment', type: 'text', required: true },
      { name: 'score', label: 'Score', type: 'number', required: true },
      { name: 'maxScore', label: 'Max Score', type: 'number', defaultValue: 100 },
      { name: 'grade', label: 'Grade', type: 'text', defaultValue: 'A' },
      { name: 'gpaPoints', label: 'GPA Points', type: 'number', defaultValue: 3.7 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Published', options: [{ label: 'Published', value: 'Published' }, { label: 'Review', value: 'Review' }] },
    ]}
  />
);

export const AttendanceModule = () => (
  <EntityCrudPage
    collection="attendance"
    title="Attendance Management"
    description="Record and audit daily student attendance registers with automatic policy compliance visibility."
    addLabel="Mark Attendance"
    statusFilterOptions={['Present', 'Late', 'Absent']}
    columns={[
      { key: 'date', label: 'Date', mono: true },
      { key: 'rollNo', label: 'Roll No', mono: true },
      { key: 'studentName', label: 'Student' },
      { key: 'classSection', label: 'Section', mono: true },
      { key: 'markedBy', label: 'Faculty' },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'rollNo', label: 'Roll No', type: 'text', required: true },
      { name: 'studentName', label: 'Student Name', type: 'text', required: true },
      { name: 'classSection', label: 'Section', type: 'text', required: true },
      { name: 'markedBy', label: 'Marked By', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Present', options: [{ label: 'Present', value: 'Present' }, { label: 'Late', value: 'Late' }, { label: 'Absent', value: 'Absent' }] },
    ]}
  />
);

export const TimetableModule = () => (
  <EntityCrudPage
    collection="timetable"
    title="Timetable Management"
    description="Weekly class schedules coordinated across rooms, sections, and assigned faculty."
    addLabel="Add Schedule Slot"
    columns={[
      { key: 'day', label: 'Day' },
      { key: 'time', label: 'Time', mono: true },
      { key: 'subject', label: 'Subject' },
      { key: 'classSection', label: 'Section', mono: true },
      { key: 'faculty', label: 'Faculty' },
      { key: 'room', label: 'Room' },
    ]}
    fields={[
      { name: 'day', label: 'Day', type: 'select', defaultValue: 'Monday', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => ({ label: d, value: d })) },
      { name: 'time', label: 'Time Slot', type: 'text', required: true, placeholder: '10:00 – 11:15' },
      { name: 'subject', label: 'Subject', type: 'text', required: true },
      { name: 'classSection', label: 'Section', type: 'text', required: true },
      { name: 'faculty', label: 'Faculty', type: 'text', required: true },
      { name: 'room', label: 'Room', type: 'text', required: true },
    ]}
  />
);

export const FeesModule = () => (
  <EntityCrudPage
    collection="fees"
    title="Fees & Payment Management"
    meta="Campus Finance Ledger"
    description="Manage tuition invoices, partial installment tracking, overdue balances, and payment receipts."
    addLabel="Issue Invoice"
    statusFilterOptions={['Paid', 'Partial', 'Overdue']}
    summaryStrip={(rows) => {
      const billed = rows.reduce((a, r) => a + Number(r.amount || 0), 0);
      const collected = rows.reduce((a, r) => a + Number(r.paid || 0), 0);
      const due = Math.max(0, billed - collected);
      return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {summaryCard('Total Billed', formatCurrency(billed), `${rows.length} invoices`)}
          {summaryCard('Collected', formatCurrency(collected), `${billed ? Math.round((collected / billed) * 100) : 0}% realization`)}
          {summaryCard('Outstanding Balance', formatCurrency(due), 'Due across open accounts')}
        </div>
      );
    }}
    columns={[
      { key: 'invoiceNo', label: 'Invoice', mono: true },
      { key: 'studentName', label: 'Student' },
      { key: 'category', label: 'Fee Category' },
      { key: 'amount', label: 'Amount', align: 'right', mono: true, render: (r) => formatCurrency(Number(r.amount)) },
      { key: 'paid', label: 'Paid', align: 'right', mono: true, render: (r) => formatCurrency(Number(r.paid)) },
      { key: 'dueDate', label: 'Due Date', mono: true },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'invoiceNo', label: 'Invoice Number', type: 'text', required: true, placeholder: 'INV-2026-4099' },
      { name: 'studentName', label: 'Student Name', type: 'text', required: true },
      { name: 'classSection', label: 'Section', type: 'text' },
      { name: 'category', label: 'Category', type: 'text', required: true, defaultValue: 'Tuition — Winter 2027' },
      { name: 'amount', label: 'Amount ($)', type: 'number', required: true },
      { name: 'paid', label: 'Paid ($)', type: 'number', defaultValue: 0 },
      { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Partial', options: [{ label: 'Paid', value: 'Paid' }, { label: 'Partial', value: 'Partial' }, { label: 'Overdue', value: 'Overdue' }] },
    ]}
  />
);

export const LibraryModule = () => (
  <EntityCrudPage
    collection="library"
    title="Library Management"
    description="Academic catalog, ISBN registry, copy inventory, and checkout availability."
    addLabel="Add Book"
    statusFilterOptions={['Available', 'Low Stock']}
    columns={[
      { key: 'isbn', label: 'ISBN', mono: true },
      { key: 'title', label: 'Book Title' },
      { key: 'author', label: 'Author' },
      { key: 'category', label: 'Category' },
      { key: 'copies', label: 'Total', align: 'right', mono: true },
      { key: 'available', label: 'Available', align: 'right', mono: true },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'isbn', label: 'ISBN', type: 'text', required: true },
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'author', label: 'Author', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'text', required: true },
      { name: 'copies', label: 'Total Copies', type: 'number', defaultValue: 10 },
      { name: 'available', label: 'Available Copies', type: 'number', defaultValue: 10 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Available', options: [{ label: 'Available', value: 'Available' }, { label: 'Low Stock', value: 'Low Stock' }] },
    ]}
  />
);

export const GamificationModule = () => (
  <EntityCrudPage
    collection="leaderboard"
    title="Gamification & Leaderboards"
    description="Celebrate consistent study streaks, completed quizzes, earned badges, and academic XP."
    addLabel="Update Entry"
    columns={[
      { key: 'rank', label: 'Rank', align: 'center', mono: true },
      { key: 'studentName', label: 'Scholar' },
      { key: 'department', label: 'Department' },
      { key: 'xp', label: 'XP Points', align: 'right', mono: true },
      { key: 'streakDays', label: 'Streak (Days)', align: 'right', mono: true },
      { key: 'badges', label: 'Badges', align: 'right', mono: true },
    ]}
    fields={[
      { name: 'rank', label: 'Rank', type: 'number', defaultValue: 6 },
      { name: 'studentName', label: 'Student Name', type: 'text', required: true },
      { name: 'department', label: 'Department', type: 'text', required: true },
      { name: 'xp', label: 'XP Points', type: 'number', defaultValue: 1000 },
      { name: 'streakDays', label: 'Streak Days', type: 'number', defaultValue: 5 },
      { name: 'badges', label: 'Badges Count', type: 'number', defaultValue: 2 },
    ]}
  />
);

export const ParentsModule = () => (
  <EntityCrudPage
    collection="guardians"
    title="Parent & Guardian Portal"
    description="Guardian contact directory, advisory check-in history, and attendance alert preferences."
    addLabel="Add Guardian"
    columns={[
      { key: 'guardianName', label: 'Guardian' },
      { key: 'studentName', label: 'Student' },
      { key: 'classSection', label: 'Section', mono: true },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone', mono: true },
      { key: 'lastCheckIn', label: 'Last Check-in', mono: true },
    ]}
    fields={[
      { name: 'guardianName', label: 'Guardian Name', type: 'text', required: true },
      { name: 'studentName', label: 'Student Name', type: 'text', required: true },
      { name: 'classSection', label: 'Section', type: 'text', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'phone', label: 'Phone', type: 'text' },
      { name: 'lastCheckIn', label: 'Last Check-in', type: 'date' },
    ]}
  />
);

export const SupportModule = () => (
  <EntityCrudPage
    collection="support"
    title="Student Support & Counseling"
    description="Confidential academic advising, financial aid requests, and wellbeing counseling tickets."
    addLabel="Open Request"
    statusFilterOptions={['Open', 'In Review', 'Resolved']}
    columns={[
      { key: 'studentName', label: 'Student' },
      { key: 'category', label: 'Category' },
      { key: 'subject', label: 'Subject' },
      { key: 'counselor', label: 'Advisor' },
      { key: 'priority', label: 'Priority', render: (r) => <StatusText value={String(r.priority)} /> },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'studentName', label: 'Student Name', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'select', defaultValue: 'Academic Counseling', options: [{ label: 'Academic Counseling', value: 'Academic Counseling' }, { label: 'Financial Aid', value: 'Financial Aid' }, { label: 'Course Advising', value: 'Course Advising' }, { label: 'Wellbeing Support', value: 'Wellbeing Support' }] },
      { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'Medium', options: [{ label: 'Low', value: 'Low' }, { label: 'Medium', value: 'Medium' }, { label: 'High', value: 'High' }] },
      { name: 'counselor', label: 'Assigned Advisor', type: 'text' },
      { name: 'subject', label: 'Summary', type: 'textarea', required: true },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Open', options: [{ label: 'Open', value: 'Open' }, { label: 'In Review', value: 'In Review' }, { label: 'Resolved', value: 'Resolved' }] },
    ]}
  />
);

export const TransportModule = () => (
  <EntityCrudPage
    collection="transport"
    title="Transport Management"
    description="Campus transit routes, electric fleet assignments, driver rosters, and departure schedules."
    addLabel="Add Route"
    statusFilterOptions={['On Time', 'Delayed 6m']}
    columns={[
      { key: 'routeCode', label: 'Route', mono: true },
      { key: 'name', label: 'Corridor' },
      { key: 'vehicle', label: 'Vehicle' },
      { key: 'driver', label: 'Driver' },
      { key: 'stops', label: 'Stops', align: 'right', mono: true },
      { key: 'students', label: 'Riders', align: 'right', mono: true },
      { key: 'departure', label: 'Departure', mono: true },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'routeCode', label: 'Route Code', type: 'text', required: true },
      { name: 'name', label: 'Route Name', type: 'text', required: true },
      { name: 'vehicle', label: 'Vehicle', type: 'text', required: true },
      { name: 'driver', label: 'Driver', type: 'text', required: true },
      { name: 'stops', label: 'Stops', type: 'number', defaultValue: 6 },
      { name: 'students', label: 'Riders', type: 'number', defaultValue: 30 },
      { name: 'departure', label: 'Departure Time', type: 'text', defaultValue: '07:15 AM' },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'On Time', options: [{ label: 'On Time', value: 'On Time' }, { label: 'Delayed 6m', value: 'Delayed 6m' }] },
    ]}
  />
);

export const HostelModule = () => (
  <EntityCrudPage
    collection="hostel"
    title="Hostel & Residence Management"
    description="Residence hall room inventories, occupant allocations, capacities, and semester housing fees."
    addLabel="Add Room"
    statusFilterOptions={['Occupied', 'Partial', 'Vacant']}
    columns={[
      { key: 'building', label: 'Residence Hall' },
      { key: 'roomNo', label: 'Room', mono: true },
      { key: 'type', label: 'Type' },
      { key: 'occupants', label: 'Occupants' },
      { key: 'capacity', label: 'Occupancy', align: 'right', mono: true, render: (r) => `${r.filled}/${r.capacity}` },
      { key: 'feePerSem', label: 'Fee / Sem', align: 'right', mono: true, render: (r) => formatCurrency(Number(r.feePerSem)) },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'building', label: 'Building', type: 'text', required: true },
      { name: 'roomNo', label: 'Room Number', type: 'text', required: true },
      { name: 'type', label: 'Room Type', type: 'select', defaultValue: 'Double Sharing', options: [{ label: 'Single Suite', value: 'Single Suite' }, { label: 'Double Sharing', value: 'Double Sharing' }] },
      { name: 'occupants', label: 'Occupants', type: 'text', defaultValue: 'Unassigned' },
      { name: 'capacity', label: 'Capacity', type: 'number', defaultValue: 2 },
      { name: 'filled', label: 'Filled Beds', type: 'number', defaultValue: 0 },
      { name: 'feePerSem', label: 'Fee per Semester ($)', type: 'number', defaultValue: 1600 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Vacant', options: [{ label: 'Vacant', value: 'Vacant' }, { label: 'Partial', value: 'Partial' }, { label: 'Occupied', value: 'Occupied' }] },
    ]}
  />
);

export const EventsModule = ({ isCalendar = false }: { isCalendar?: boolean }) => (
  <EntityCrudPage
    collection="events"
    title={isCalendar ? 'Academic Calendar' : 'Campus Events Management'}
    description="Track symposiums, workshops, parent consultations, competitions, and institutional milestones."
    addLabel="Add Event"
    statusFilterOptions={['Published', 'Planned']}
    columns={[
      { key: 'date', label: 'Date', mono: true },
      { key: 'title', label: 'Event' },
      { key: 'category', label: 'Category' },
      { key: 'venue', label: 'Venue' },
      { key: 'organizer', label: 'Organizer' },
      { key: 'attendees', label: 'Est. Attendees', align: 'right', mono: true },
      { key: 'status', label: 'Status', render: (r) => <StatusText value={String(r.status)} /> },
    ]}
    fields={[
      { name: 'title', label: 'Event Title', type: 'text', required: true },
      { name: 'date', label: 'Event Date', type: 'date', required: true },
      { name: 'category', label: 'Category', type: 'select', defaultValue: 'Academic', options: [{ label: 'Academic', value: 'Academic' }, { label: 'Workshop', value: 'Workshop' }, { label: 'Community', value: 'Community' }, { label: 'Competition', value: 'Competition' }] },
      { name: 'venue', label: 'Venue', type: 'text', required: true },
      { name: 'organizer', label: 'Organizer', type: 'text' },
      { name: 'attendees', label: 'Expected Attendees', type: 'number', defaultValue: 100 },
      { name: 'status', label: 'Status', type: 'select', defaultValue: 'Planned', options: [{ label: 'Planned', value: 'Planned' }, { label: 'Published', value: 'Published' }] },
    ]}
  />
);

export const ForumsModule = () => (
  <EntityCrudPage
    collection="discussions"
    title="Discussion Forums"
    description="Course-linked academic Q&A threads where faculty and scholars collaborate asynchronously."
    addLabel="Start Thread"
    columns={[
      { key: 'category', label: 'Course', mono: true },
      { key: 'title', label: 'Discussion Topic' },
      { key: 'author', label: 'Author' },
      { key: 'role', label: 'Role' },
      { key: 'replies', label: 'Replies', align: 'right', mono: true },
      { key: 'lastActivity', label: 'Updated', mono: true },
    ]}
    fields={[
      { name: 'category', label: 'Course Code', type: 'text', required: true, defaultValue: 'CS-240' },
      { name: 'title', label: 'Thread Title', type: 'text', required: true },
      { name: 'author', label: 'Author', type: 'text', required: true },
      { name: 'role', label: 'Role', type: 'select', defaultValue: 'Student', options: [{ label: 'Student', value: 'Student' }, { label: 'Teacher', value: 'Teacher' }] },
      { name: 'body', label: 'Question / Post', type: 'textarea', required: true },
      { name: 'replies', label: 'Replies', type: 'number', defaultValue: 0 },
    ]}
  />
);

export const NotificationsModule = () => (
  <EntityCrudPage
    collection="notifications"
    title="Notifications & Announcements"
    description="Publish institutional broadcasts, exam alerts, advisory notices, and RAG knowledge updates."
    addLabel="Post Announcement"
    columns={[
      { key: 'category', label: 'Category' },
      { key: 'title', label: 'Headline' },
      { key: 'audience', label: 'Audience' },
      { key: 'body', label: 'Message', render: (r) => <span className="line-clamp-2 max-w-md">{String(r.body)}</span> },
    ]}
    fields={[
      { name: 'title', label: 'Headline', type: 'text', required: true },
      { name: 'category', label: 'Category', type: 'select', defaultValue: 'Academic', options: [{ label: 'Academic', value: 'Academic' }, { label: 'Advisory', value: 'Advisory' }, { label: 'Knowledge Base', value: 'Knowledge Base' }, { label: 'Campus', value: 'Campus' }] },
      { name: 'audience', label: 'Target Audience', type: 'select', defaultValue: 'All', options: [{ label: 'All', value: 'All' }, { label: 'Leadership', value: 'Leadership' }, { label: 'Faculty', value: 'Faculty' }, { label: 'Students', value: 'Students' }] },
      { name: 'body', label: 'Announcement Body', type: 'textarea', required: true },
    ]}
  />
);

export const AuditLogsModule = () => (
  <EntityCrudPage
    collection="audit-logs"
    endpoint="/api/audit-logs"
    readOnlyOverride
    allowExport={false}
    title="Audit Logs & Security"
    meta="Immutable Activity Trail"
    description="Review authentication events, RBAC policy updates, document indexing, exports, and data mutations."
    columns={[
      { key: 'createdAt', label: 'Timestamp', mono: true, render: (r) => new Date(String(r.createdAt)).toLocaleString() },
      { key: 'actorName', label: 'Actor' },
      { key: 'actorRole', label: 'Role', mono: true },
      { key: 'action', label: 'Event', mono: true },
      { key: 'resource', label: 'Resource', mono: true },
      { key: 'severity', label: 'Severity', render: (r) => <StatusText value={String(r.severity)} /> },
    ]}
    fields={[]}
  />
);
