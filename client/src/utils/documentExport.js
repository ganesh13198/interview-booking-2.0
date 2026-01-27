import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/* ================= HELPERS ================= */

function safeFileName(name = "") {
  return name
    .trim()                 
    .replace(/\s+/g, " ") 
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .replace(/ /g, "_");
}


/* ================= INITIAL REGISTRATION PDF ================= */

export function downloadRegistrationPDF(companyName, formData) {
  const doc = new jsPDF("p", "mm", "a4");

  autoTable(doc, {
    startY: 25,
    body: [
      ["Company Name:", companyName],
      ["Full Name (As Per Aadhaar):", formData["Full Name (As Per Aadhaar)"] || ""],
      ["Father Name:", formData["Father Name"] || ""],
      ["Mother Name:", formData["Mother Name"] || ""],
      ["PAN Number:", formData["PAN Number"] || ""],
      ["Date Of Birth:", formData["Date Of Birth"] || ""],
      ["UAN Number:", formData["UAN Number"] || ""],
      ["Permanent Address (As Per Aadhaar):", formData["Permanent Address (As Per Aadhaar)"] || ""],
      ["Offer Date:", formData["Offer Date (Not Holiday or Saturday or Sunday)"] || ""],
      ["Joining Date:", formData["Joining Date (Not Holiday or Saturday or Sunday)"] || ""],
      ["Joining CTC:", formData["Joining CTC"] || ""],
      ["Joining Designation:", formData["Joining Designation"] || ""],
      ["Recent Hike Date:", formData["Recent Hike Date (Not Holiday or Saturday or Sunday)"] || ""],
      ["Current CTC:", formData["Current CTC"] || ""],
      ["Current Designation:", formData["Current Designation"] || ""],
      ["Resignation Date:", formData["Resignation Date (Not Holiday or Saturday or Sunday)"] || ""],
      ["Reliving Date (Last Working Day):",
  formData["Reliving or Last Working Day Date (Not Holiday or Saturday or Sunday)"] || ""
],
      ["PF Required:", formData["PF Required"] || ""],
      ["Highest Education Qualification:", formData["Highest Education Qualification"] || ""],
      ["Year of Pass:", formData["Year of Pass"] || ""],
      ["Technology (Course Name):", formData["Technology (Course Name)"] || ""],
      ["Bank Name:", formData["Bank Name"] || ""],
      ["Bank Account Number:", formData["Bank Account Number"] || ""],
      ["Bank Branch:", formData["Bank Branch"] || ""],
      ["Bank IFSC Code:", formData["Bank IFSC Code"] || ""],
      ["Gender:", formData["Gender"] || ""],
      ["Marriage Status:", formData["Marriage Status"] || ""],
    ],
    theme: "grid",
    styles: {
      fontSize: 10,
      cellPadding: 2,
      overflow: "linebreak",
    },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: [240, 240, 240] },
    },
  });

  doc.setFillColor(155, 187, 89);
  doc.rect(10, 10, 190, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Registration Form", 14, 17);

  const studentName = safeFileName(
    formData["Full Name (As Per Aadhaar)"] || "Student"
  );

  doc.save(`${studentName}_Initial_Docs.pdf`);
}

/* ================= FINAL DOCUMENT PDF (✅ FIXED) ================= */

export function downloadFinalPDF(companyName, formData, finalFormData) {
  const doc = new jsPDF("p", "mm", "a4");

  autoTable(doc, {
    startY: 25,
    body: [
      ["Name:", formData["Full Name (As Per Aadhaar)"] || ""],
      ["Consultancy Name:", companyName || ""],
      ["Employee ID:", finalFormData?.employeeId || ""],

      ["Date of Joining:",
        formData["Joining Date (Not Holiday or Saturday or Sunday)"] || ""
      ],

      ["Resignation Date:",
        finalFormData?.resignationDate || ""
      ],
      ["Relieving Date:",
        finalFormData?.relievingDate || ""
      ],
      ["Experience Letter Date:",
        finalFormData?.experienceLetterDate || ""
      ],
    ],
    theme: "grid",
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: [240, 240, 240] },
    },
  });

  doc.setFillColor(155, 187, 89);
  doc.rect(10, 10, 190, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Final Documents", 14, 17);

  const studentName = safeFileName(
    formData["Full Name (As Per Aadhaar)"] || "Student"
  );

  doc.save(`${studentName}_Final_Docs.pdf`);
}


/* ================= INTERNSHIP PDF ================= */

export function downloadInternshipPDF(companyName, formData) {
  const doc = new jsPDF("p", "mm", "a4");

  autoTable(doc, {
    startY: 25,
    body: [
      ["Company Name:", companyName || ""],
      ["Full Name (As Per Aadhaar):", formData["Full Name (As Per Aadhaar)"] || ""],
      ["Father Name:", formData["Father Name"] || ""],
      ["Mother Name:", formData["Mother Name"] || ""],
      ["Date Of Birth:", formData["Date Of Birth"] || ""],
      ["Offer Date:", formData["Offer Date"] || ""],
      ["Joining Date:", formData["Joining Date"] || ""],
      ["Joining Designation:", formData["Joining Designation"] || ""],
      ["Current Designation:", formData["Current Designation"] || ""],
      ["Resignation Date:", formData["Resignation Date"] || ""],
      ["Reliving Date (Last Working Day):", formData["Reliving Date (Last Working Day)"] || ""],
      ["Highest Education Qualification:", formData["Highest Education Qualification"] || ""],
      ["Year of Pass:", formData["Year of Pass"] || ""],
      ["Technology (Course Name):", formData["Technology (Course Name)"] || ""],
      ["Gender:", formData["Gender"] || ""],
      ["Permanent Address:", formData["Permanent Address (As Per Aadhaar)"] || ""],
    ],
    theme: "grid",
    styles: { fontSize: 10, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: [240, 240, 240] },
    },
  });

  doc.setFillColor(155, 187, 89);
  doc.rect(10, 10, 190, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Internship Form", 14, 17);

  const studentName = safeFileName(
    formData["Full Name (As Per Aadhaar)"] || "Student"
  );

  doc.save(`${studentName}_Internship_Docs.pdf`);
}
