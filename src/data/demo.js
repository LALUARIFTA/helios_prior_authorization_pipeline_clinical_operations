// Fictional records for the public demo.
export function getDefaultData() {
  return {
    cases: [
      // Needs review (3 cards)
      { id: 'AUTH-849201', procedure: 'MRI · Lumbar Spine', category: 'Imaging', patient: 'James Carter', provider: 'Dr. Wilson', payer: 'UnitedHealthcare', stage: 'needs_review', odds: 78, note: 'Needs documentation', noteColor: 'amber', missing: '1 doc', dueDate: '2026-09-24', dueLabel: 'Sep 24', priority: 'High', value: 4850, cpt: '72148', denialReason: '' },
      { id: 'AUTH-849202', procedure: 'Knee Arthroscopy', category: 'Surgery', patient: 'Maria Gonzalez', provider: 'Dr. Chen', payer: 'Aetna', stage: 'needs_review', odds: 61, note: 'Missing clinical notes', noteColor: 'amber', missing: '2 docs', dueDate: '2026-09-25', dueLabel: 'Sep 25', priority: 'Normal', value: 9400, cpt: '29881', denialReason: '' },
      { id: 'AUTH-849203', procedure: 'Sleep Study · In lab', category: 'Imaging', patient: 'David Kim', provider: 'Dr. Patel', payer: 'Anthem', stage: 'needs_review', odds: 54, note: 'In clinical review', noteColor: 'violet', missing: '1 doc', dueDate: '2026-09-28', dueLabel: 'Sep 28', priority: 'Normal', value: 3200, cpt: '95810', denialReason: '' },

      // Ready to submit (3 cards)
      { id: 'AUTH-849204', procedure: 'PET Scan · Whole body', category: 'Imaging', patient: 'Olivia Brown', provider: 'Dr. Haddad', payer: 'Aetna', stage: 'ready_to_submit', odds: 88, note: 'Packet complete', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-23', dueLabel: 'Sep 23', priority: 'Urgent', value: 7600, cpt: '78816', denialReason: '' },
      { id: 'AUTH-849205', procedure: 'Echocardiogram', category: 'Imaging', patient: 'Grace Liu', provider: 'Dr. Haddad', payer: 'BlueCross BlueShield', stage: 'ready_to_submit', odds: 83, note: 'Awaiting provider sign off', noteColor: 'amber', missing: 'None', dueDate: '2026-09-24', dueLabel: 'Sep 24', priority: 'High', value: 2950, cpt: '93306', denialReason: '' },
      { id: 'AUTH-849206', procedure: 'Botox · Migraine', category: 'Infusion', patient: 'Aisha Rahman', provider: 'Dr. Patel', payer: 'Kaiser Permanente', stage: 'ready_to_submit', odds: 72, note: 'Packet complete', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-26', dueLabel: 'Sep 26', priority: 'Normal', value: 2400, cpt: '64615', denialReason: '' },

      // Submitted (3 cards)
      { id: 'AUTH-849207', procedure: 'CT · Chest', category: 'Imaging', patient: 'Marcus Hill', provider: 'Dr. Chen', payer: 'Humana', stage: 'submitted', odds: 81, note: 'Sent through payer portal', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-22', dueLabel: 'Sep 22', priority: 'Urgent', value: 3100, cpt: '71260', denialReason: '' },
      { id: 'AUTH-849208', procedure: 'Colonoscopy', category: 'Surgery', patient: 'Ethan Moore', provider: 'Dr. Haddad', payer: 'Cigna', stage: 'submitted', odds: 90, note: 'Sent by fax · confirmed', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-23', dueLabel: 'Sep 23', priority: 'Normal', value: 4200, cpt: '45378', denialReason: '' },
      { id: 'AUTH-849209', procedure: 'MRI · Brain', category: 'Imaging', patient: 'Sofia Rossi', provider: 'Dr. Wilson', payer: 'UnitedHealthcare', stage: 'submitted', odds: 76, note: 'Sent through payer portal', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-25', dueLabel: 'Sep 25', priority: 'High', value: 5100, cpt: '70553', denialReason: '' },

      // Pending (3 cards)
      { id: 'AUTH-849210', procedure: 'Spinal Fusion · L4 to L5', category: 'Surgery', patient: 'Thomas Reed', provider: 'Dr. Wilson', payer: 'UnitedHealthcare', stage: 'pending', odds: 47, note: 'Peer to peer requested', noteColor: 'rose', missing: 'None', dueDate: '2026-09-25', dueLabel: 'Sep 25', priority: 'Urgent', value: 28500, cpt: '22612', denialReason: '' },
      { id: 'AUTH-849211', procedure: 'Epidural Injection', category: 'Therapy', patient: 'Noah Davis', provider: 'Dr. Patel', payer: 'Cigna', stage: 'pending', odds: 69, note: 'Pending payer review', noteColor: 'amber', missing: 'None', dueDate: '2026-09-24', dueLabel: 'Sep 24', priority: 'Normal', value: 2650, cpt: '62323', denialReason: '' },
      { id: 'AUTH-849212', procedure: 'Hip Replacement', category: 'Surgery', patient: 'Carol Nguyen', provider: 'Dr. Chen', payer: 'Anthem', stage: 'pending', odds: 74, note: 'Pending payer review', noteColor: 'amber', missing: 'None', dueDate: '2026-09-29', dueLabel: 'Sep 29', priority: 'High', value: 19800, cpt: '27130', denialReason: '' },

      // Additional info (3 cards)
      { id: 'AUTH-849213', procedure: 'CT · Abdomen', category: 'Imaging', patient: 'Emma Wilson', provider: 'Dr. Chen', payer: 'Cigna', stage: 'additional_info', odds: 66, note: 'Payer request open', noteColor: 'amber', missing: '1 doc', dueDate: '2026-09-26', dueLabel: 'Sep 26', priority: 'High', value: 3450, cpt: '74177', denialReason: '' },
      { id: 'AUTH-849214', procedure: 'Physical Therapy', category: 'Therapy', patient: 'Ben Ortiz', provider: 'Dr. Patel', payer: 'Humana', stage: 'additional_info', odds: 58, note: 'Payer request open', noteColor: 'amber', missing: '2 docs', dueDate: '2026-09-24', dueLabel: 'Sep 24', priority: 'Normal', value: 1900, cpt: '97110', denialReason: '' },
      { id: 'AUTH-849215', procedure: 'Infusion · Infliximab', category: 'Infusion', patient: 'Julia Stein', provider: 'Dr. Haddad', payer: 'BlueCross BlueShield', stage: 'additional_info', odds: 71, note: 'Response drafted', noteColor: 'amber', missing: 'None', dueDate: '2026-09-27', dueLabel: 'Sep 27', priority: 'High', value: 6400, cpt: 'J1745', denialReason: '' },

      // Decided — Approved (4 cards)
      { id: 'AUTH-849120', procedure: 'MRI · Knee', category: 'Imaging', patient: 'Linda Park', provider: 'Dr. Wilson', payer: 'Aetna', stage: 'approved', odds: 94, note: 'Approved electronically', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-22', dueLabel: 'Sep 22', priority: 'Normal', value: 3800, cpt: '73721', denialReason: '' },
      { id: 'AUTH-849117', procedure: 'Mammogram · Diagnostic', category: 'Imaging', patient: 'Rita Shah', provider: 'Dr. Haddad', payer: 'Cigna', stage: 'approved', odds: 96, note: 'Approved via portal', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-22', dueLabel: 'Sep 22', priority: 'Normal', value: 1450, cpt: '77066', denialReason: '' },
      { id: 'AUTH-849102', procedure: 'EMG · Upper limb', category: 'Therapy', patient: 'Paul Adams', provider: 'Dr. Patel', payer: 'Humana', stage: 'approved', odds: 91, note: 'Approved electronically', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-22', dueLabel: 'Sep 22', priority: 'Normal', value: 1850, cpt: '95886', denialReason: '' },
      { id: 'AUTH-849096', procedure: 'Cataract Surgery', category: 'Surgery', patient: 'Helen Novak', provider: 'Dr. Chen', payer: 'Anthem', stage: 'approved', odds: 95, note: 'Approved with auth code', noteColor: 'emerald', missing: 'None', dueDate: '2026-09-22', dueLabel: 'Sep 22', priority: 'Normal', value: 5200, cpt: '66984', denialReason: '' },

      // Decided — Denied (2 cards)
      { id: 'AUTH-849088', procedure: 'Physical Therapy', category: 'Therapy', patient: 'Robert Smith', provider: 'Dr. Patel', payer: 'Humana', stage: 'denied', odds: 32, note: 'Appeal eligible', noteColor: 'rose', missing: '2 docs', dueDate: '2026-09-22', dueLabel: 'Sep 22', priority: 'High', value: 2100, cpt: '97140', denialReason: 'Insufficient documentation' },
      { id: 'AUTH-849081', procedure: 'Genetic Panel', category: 'Imaging', patient: 'Amy Cole', provider: 'Dr. Wilson', payer: 'UnitedHealthcare', stage: 'denied', odds: 28, note: 'Peer-to-peer scheduled', noteColor: 'rose', missing: '1 doc', dueDate: '2026-09-22', dueLabel: 'Sep 22', priority: 'Urgent', value: 4600, cpt: '81479', denialReason: 'Not medically necessary' }
    ],
    payers: [
      { id: 'PAY-01', name: 'UnitedHealthcare', portal: 'Optum API', avgDays: 2.8, approvalRate: 84, activeCases: 31, status: 'Connected' },
      { id: 'PAY-02', name: 'Aetna', portal: 'Availity EDI', avgDays: 2.1, approvalRate: 89, activeCases: 24, status: 'Connected' },
      { id: 'PAY-03', name: 'Humana', portal: 'Availity EDI', avgDays: 3.4, approvalRate: 78, activeCases: 19, status: 'Connected' },
      { id: 'PAY-04', name: 'BlueCross BlueShield', portal: 'Direct Portal', avgDays: 2.5, approvalRate: 86, activeCases: 22, status: 'Connected' },
      { id: 'PAY-05', name: 'Cigna', portal: 'CoverMyMeds', avgDays: 2.9, approvalRate: 82, activeCases: 18, status: 'Connected' },
      { id: 'PAY-06', name: 'Anthem', portal: 'Availity EDI', avgDays: 3.1, approvalRate: 81, activeCases: 14, status: 'Maintenance' },
      { id: 'PAY-07', name: 'Kaiser Permanente', portal: 'Secure Fax / API', avgDays: 2.3, approvalRate: 88, activeCases: 11, status: 'Connected' }
    ],
    documents: [
      { id: 'DOC-301', title: 'Lumbar Spine MRI Referral & Radiology Notes', caseId: 'AUTH-849201', patient: 'James Carter', type: 'Radiology Order', status: 'Missing', updated: 'Sep 21, 2026' },
      { id: 'DOC-302', title: 'Orthopedic Conservative Therapy History', caseId: 'AUTH-849202', patient: 'Maria Gonzalez', type: 'Clinical Notes', status: 'Missing', updated: 'Sep 21, 2026' },
      { id: 'DOC-303', title: 'Whole-Body PET Oncology Staging Packet', caseId: 'AUTH-849204', patient: 'Olivia Brown', type: 'Complete Packet', status: 'Verified', updated: 'Sep 22, 2026' },
      { id: 'DOC-304', title: 'Cardiology Echo Physician Attestation', caseId: 'AUTH-849205', patient: 'Grace Liu', type: 'Provider Sign-Off', status: 'Pending', updated: 'Sep 22, 2026' },
      { id: 'DOC-305', title: 'L4-L5 Spinal Fusion Surgical Necessity Brief', caseId: 'AUTH-849210', patient: 'Thomas Reed', type: 'Peer-to-Peer Brief', status: 'Verified', updated: 'Sep 22, 2026' },
      { id: 'DOC-306', title: 'Abdominal CT Contrast Lab Panel (eGFR)', caseId: 'AUTH-849213', patient: 'Emma Wilson', type: 'Lab Result', status: 'Missing', updated: 'Sep 23, 2026' },
      { id: 'DOC-307', title: 'Infliximab Step-Therapy Failure Summary', caseId: 'AUTH-849215', patient: 'Julia Stein', type: 'Medication History', status: 'Verified', updated: 'Sep 23, 2026' }
    ],
    denials: [
      { id: 'DEN-501', caseId: 'AUTH-849088', procedure: 'Physical Therapy', patient: 'Robert Smith', payer: 'Humana', reason: 'Insufficient documentation', appealStatus: 'Drafting', deadline: 'Oct 05, 2026', value: 2100 },
      { id: 'DEN-502', caseId: 'AUTH-849081', procedure: 'Genetic Panel', patient: 'Amy Cole', payer: 'UnitedHealthcare', reason: 'Not medically necessary', appealStatus: 'Peer-to-Peer', deadline: 'Oct 02, 2026', value: 4600 },
      { id: 'DEN-503', caseId: 'AUTH-848994', procedure: 'Lumbar Facet Block', patient: 'Daniel Park', payer: 'Cigna', reason: 'Step therapy required', appealStatus: 'Submitted', deadline: 'Oct 10, 2026', value: 3350 },
      { id: 'DEN-504', caseId: 'AUTH-848960', procedure: 'Biologic Infusion', patient: 'Rachel Green', payer: 'Anthem', reason: 'Out-of-network facility', appealStatus: 'Overturned', deadline: 'Sep 28, 2026', value: 7800 }
    ],
    notifications: [
      { id: 'n1', title: 'Peer-to-peer requested', desc: 'Thomas Reed (Spinal Fusion · L4 to L5) flagged by UnitedHealthcare.', time: '8m ago', unread: true, type: 'warning' },
      { id: 'n2', title: 'Authorization approved', desc: 'Linda Park (MRI · Knee) approved with code AUTH-849120.', time: '42m ago', unread: true, type: 'success' },
      { id: 'n3', title: 'Missing clinical notes', desc: 'Maria Gonzalez (Knee Arthroscopy) needs 2 docs before Sep 25.', time: '2h ago', unread: true, type: 'info' },
      { id: 'n4', title: 'Payer packet transmitted', desc: 'Marcus Hill (CT · Chest) confirmed via Humana portal.', time: '4h ago', unread: false, type: 'success' }
    ]
  };
}
