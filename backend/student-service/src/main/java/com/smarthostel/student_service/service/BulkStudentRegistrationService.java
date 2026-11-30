package com.smarthostel.student_service.service;

import com.smarthostel.student_service.dto.BulkRegistrationResponse;
import com.smarthostel.student_service.entity.Student;
import com.smarthostel.student_service.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class BulkStudentRegistrationService {

    private final StudentRepository studentRepository;

    private final RestTemplate restTemplate =
            AuthServiceRestTemplate.create("http://localhost:8081");

    private static final String AUTH_SERVICE_URL =
            "http://localhost:8081";

    private static final String FEE_SERVICE_URL =
            "http://localhost:8087";

    public BulkRegistrationResponse importStudents(
            MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Excel file is required");
        }

        String filename = file.getOriginalFilename();

        if (filename == null ||
                (!filename.toLowerCase().endsWith(".xlsx")
                        && !filename.toLowerCase().endsWith(".xls"))) {

            throw new RuntimeException(
                    "Only Excel files are allowed"
            );
        }

        List<BulkRegistrationResponse.RowResult> results =
                new ArrayList<>();

        int totalRows = 0;
        int successCount = 0;
        int failedCount = 0;

        try (InputStream inputStream = file.getInputStream();
             Workbook workbook = WorkbookFactory.create(inputStream)) {

            Sheet sheet = workbook.getSheetAt(0);

            if (sheet.getLastRowNum() < 1) {
                throw new RuntimeException(
                        "Excel file has no student data"
                );
            }

            Row headerRow = sheet.getRow(0);

            if (headerRow == null) {
                throw new RuntimeException(
                        "Excel header row is missing"
                );
            }

            Map<String, Integer> headers =
                    buildHeaders(headerRow);

            validateRequiredHeaders(headers);

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {

                Row row = sheet.getRow(i);

                if (row == null || isEmptyRow(row)) {
                    continue;
                }

                totalRows++;

                int excelRowNumber = i + 1;

                String studentId =
                        getString(
                                row,
                                headers,
                                "Student ID"
                        );

                String firstName =
                        getString(
                                row,
                                headers,
                                "First Name"
                        );

                String lastName =
                        getString(
                                row,
                                headers,
                                "Last Name"
                        );

                String studentName =
                        ((firstName != null ? firstName : "")
                                + " "
                                + (lastName != null ? lastName : ""))
                                .trim();

                Long createdStudentId = null;
                Long createdAuthUserId = null;

                String loginUsername = null;
                String temporaryPassword = null;

                try {

                    // =====================================================
                    // 1. BUILD STUDENT
                    // =====================================================

                    Student student =
                            buildStudent(row, headers);

                    validateStudent(student);

                    // =====================================================
                    // 2. DUPLICATE STUDENT CHECK
                    // =====================================================

                    if (studentRepository.existsByStudentId(
                            student.getStudentId())) {

                        throw new RuntimeException(
                                "Student ID already exists: "
                                        + student.getStudentId()
                        );
                    }

                    if (studentRepository.existsByEmail(
                            student.getEmail())) {

                        throw new RuntimeException(
                                "Email already exists: "
                                        + student.getEmail()
                        );
                    }

                    // =====================================================
                    // 3. SAVE STUDENT
                    // =====================================================

                    Student savedStudent =
                            studentRepository.save(student);

                    createdStudentId =
                            savedStudent.getId();

                    // =====================================================
                    // 4. CREATE STUDENT LOGIN ACCOUNT
                    // =====================================================

                    loginUsername =
                            savedStudent.getStudentId();

                    temporaryPassword =
                            savedStudent.getStudentId()
                                    + "@123";

                    createdAuthUserId =
                            createStudentLoginAccount(
                                    savedStudent,
                                    temporaryPassword
                            );

                    // =====================================================
                    // 5. CREATE FEE
                    // =====================================================

                    createFeeIfProvided(
                            row,
                            headers,
                            savedStudent
                    );

                    // =====================================================
                    // 6. SUCCESS
                    // =====================================================

                    successCount++;

                    String successMessage =
                            "Student registered successfully"
                                    + " | Login account created";

                    BigDecimal totalFees =
                            getBigDecimal(
                                    row,
                                    headers,
                                    "Total Fees"
                            );

                    if (totalFees != null &&
                            totalFees.compareTo(
                                    BigDecimal.ZERO
                            ) > 0) {

                        successMessage +=
                                " | Fee created";
                    }

                    results.add(
                            BulkRegistrationResponse.RowResult
                                    .builder()
                                    .rowNumber(excelRowNumber)
                                    .studentId(
                                            savedStudent.getStudentId()
                                    )
                                    .studentName(
                                            buildStudentName(
                                                    savedStudent
                                            )
                                    )
                                    .status("SUCCESS")
                                    .message(successMessage)
                                    .loginUsername(loginUsername)
                                    .temporaryPassword(
                                            temporaryPassword
                                    )
                                    .build()
                    );

                } catch (Exception e) {

                    failedCount++;

                    // =====================================================
                    // ROLLBACK AUTH USER
                    // =====================================================

                    if (createdAuthUserId != null) {

                        try {

                            deleteAuthUser(
                                    createdAuthUserId
                            );

                        } catch (Exception ignored) {
                        }
                    }

                    // =====================================================
                    // ROLLBACK STUDENT
                    // =====================================================

                    if (createdStudentId != null) {

                        try {

                            studentRepository.deleteById(
                                    createdStudentId
                            );

                        } catch (Exception ignored) {
                        }
                    }

                    results.add(
                            BulkRegistrationResponse.RowResult
                                    .builder()
                                    .rowNumber(excelRowNumber)
                                    .studentId(studentId)
                                    .studentName(studentName)
                                    .status("FAILED")
                                    .message(
                                            getSafeMessage(e)
                                    )
                                    .loginUsername(loginUsername)
                                    .temporaryPassword(
                                            temporaryPassword
                                    )
                                    .build()
                    );
                }
            }

        } catch (Exception e) {

            throw new RuntimeException(
                    "Unable to read Excel file: "
                            + getSafeMessage(e)
            );
        }

        return BulkRegistrationResponse.builder()
                .totalRows(totalRows)
                .successCount(successCount)
                .failedCount(failedCount)
                .results(results)
                .build();
    }

    // ==========================================================
    // CREATE STUDENT LOGIN ACCOUNT
    // ==========================================================

    private Long createStudentLoginAccount(
            Student student,
            String temporaryPassword) {

        Map<String, Object> userRequest =
                new HashMap<>();

        userRequest.put(
                "username",
                student.getStudentId()
        );

        userRequest.put(
                "email",
                student.getEmail()
        );

        userRequest.put(
                "password",
                temporaryPassword
        );

        userRequest.put(
                "mobileNumber",
                student.getMobileNumber()
        );

        userRequest.put(
                "role",
                "STUDENT"
        );

        userRequest.put(
                "enabled",
                true
        );

        try {

            HttpHeaders httpHeaders =
                    new HttpHeaders();

            httpHeaders.setContentType(
                    MediaType.APPLICATION_JSON
            );

            httpHeaders.setAccept(
                    Collections.singletonList(
                            MediaType.APPLICATION_JSON
                    )
            );

            HttpEntity<Map<String, Object>> requestEntity =
                    new HttpEntity<>(
                            userRequest,
                            httpHeaders
                    );

            ResponseEntity<Map> response =
                    restTemplate.exchange(
                            AUTH_SERVICE_URL
                                    + "/api/auth/users",
                            HttpMethod.POST,
                            requestEntity,
                            Map.class
                    );

            if (!response.getStatusCode()
                    .is2xxSuccessful()) {

                throw new RuntimeException(
                        "Auth Service failed. HTTP status: "
                                + response.getStatusCode()
                );
            }

            Map body = response.getBody();

            if (body == null ||
                    body.get("id") == null) {

                throw new RuntimeException(
                        "Auth Service did not return user ID"
                );
            }

            Number id =
                    (Number) body.get("id");

            return id.longValue();

        } catch (Exception e) {

            throw new RuntimeException(
                    "Student login account creation failed: "
                            + getSafeMessage(e)
            );
        }
    }

    // ==========================================================
    // DELETE AUTH USER
    // ==========================================================

    private void deleteAuthUser(Long userId) {

        try {

            restTemplate.delete(
                    AUTH_SERVICE_URL
                            + "/api/auth/users/"
                            + userId
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Unable to rollback login account: "
                            + getSafeMessage(e)
            );
        }
    }

    // ==========================================================
    // BUILD STUDENT
    // ==========================================================

    private Student buildStudent(
            Row row,
            Map<String, Integer> headers) {

        return Student.builder()

                .studentId(
                        requiredString(
                                row,
                                headers,
                                "Student ID"
                        )
                )

                .firstName(
                        requiredString(
                                row,
                                headers,
                                "First Name"
                        )
                )

                .lastName(
                        requiredString(
                                row,
                                headers,
                                "Last Name"
                        )
                )

                .email(
                        requiredString(
                                row,
                                headers,
                                "Email"
                        )
                )

                .mobileNumber(
                        getString(
                                row,
                                headers,
                                "Mobile Number"
                        )
                )

                .gender(
                        getString(
                                row,
                                headers,
                                "Gender"
                        )
                )

                .dateOfBirth(
                        getDate(
                                row,
                                headers,
                                "Date of Birth"
                        )
                )

                .course(
                        getString(
                                row,
                                headers,
                                "Course"
                        )
                )

                .semester(
                        getInteger(
                                row,
                                headers,
                                "Semester"
                        )
                )

                .enrollmentDate(
                        getDate(
                                row,
                                headers,
                                "Enrollment Date"
                        )
                )

                .address(
                        getString(
                                row,
                                headers,
                                "Address"
                        )
                )

                .city(
                        getString(
                                row,
                                headers,
                                "City"
                        )
                )

                .state(
                        getString(
                                row,
                                headers,
                                "State"
                        )
                )

                .status(
                        defaultValue(
                                getString(
                                        row,
                                        headers,
                                        "Status"
                                ),
                                "ACTIVE"
                        )
                )

                .team(
                        requiredString(
                                row,
                                headers,
                                "Team"
                        )
                )

                // Room bulk registrationમાં નથી.
                // Room પછી Room Page પરથી assign થશે.
                .roomNumber(null)

                .build();
    }

    // ==========================================================
    // VALIDATE STUDENT
    // ==========================================================

    private void validateStudent(
            Student student) {

        if (student.getStudentId() == null ||
                student.getStudentId().isBlank()) {

            throw new RuntimeException(
                    "Student ID is required"
            );
        }

        if (student.getFirstName() == null ||
                student.getFirstName().isBlank()) {

            throw new RuntimeException(
                    "First Name is required"
            );
        }

        if (student.getLastName() == null ||
                student.getLastName().isBlank()) {

            throw new RuntimeException(
                    "Last Name is required"
            );
        }

        if (student.getEmail() == null ||
                student.getEmail().isBlank() ||
                !student.getEmail().contains("@")) {

            throw new RuntimeException(
                    "Valid Email is required"
            );
        }

        if (student.getTeam() == null ||
                student.getTeam().isBlank()) {

            throw new RuntimeException(
                    "Team is required"
            );
        }
    }

    // ==========================================================
    // CREATE FEE
    // ==========================================================

    private void createFeeIfProvided(
            Row row,
            Map<String, Integer> headers,
            Student student) {

        BigDecimal totalFees =
                getBigDecimal(
                        row,
                        headers,
                        "Total Fees"
                );

        if (totalFees == null ||
                totalFees.compareTo(
                        BigDecimal.ZERO
                ) <= 0) {

            return;
        }

        BigDecimal paidFees =
                getBigDecimal(
                        row,
                        headers,
                        "Paid Fees"
                );

        if (paidFees == null) {
            paidFees = BigDecimal.ZERO;
        }

        if (paidFees.compareTo(totalFees) > 0) {

            throw new RuntimeException(
                    "Paid Fees cannot be greater than Total Fees"
            );
        }

        LocalDate dueDate =
                getDate(
                        row,
                        headers,
                        "Due Date"
                );

        if (dueDate == null) {

            dueDate =
                    student.getEnrollmentDate() != null
                            ? student.getEnrollmentDate()
                            : LocalDate.now();
        }

        LocalDate paymentDate =
                getDate(
                        row,
                        headers,
                        "Payment Date"
                );

        String paymentMethod =
                getString(
                        row,
                        headers,
                        "Payment Method"
                );

        String transactionId =
                getString(
                        row,
                        headers,
                        "Transaction ID"
                );

        String remarks =
                getString(
                        row,
                        headers,
                        "Remarks"
                );

        if (student.getId() == null) {

            throw new RuntimeException(
                    "Student database ID is missing"
            );
        }

        Map<String, Object> feeRequest =
                new HashMap<>();

        feeRequest.put(
                "studentId",
                student.getId()
        );

        feeRequest.put(
                "amount",
                totalFees
        );

        feeRequest.put(
                "paidAmount",
                paidFees
        );

        feeRequest.put(
                "feeType",
                "HOSTEL"
        );

        feeRequest.put(
                "dueDate",
                dueDate.toString()
        );

        if (paymentDate != null) {

            feeRequest.put(
                    "paymentDate",
                    paymentDate.toString()
            );
        }

        if (paymentMethod != null &&
                !paymentMethod.isBlank()) {

            feeRequest.put(
                    "paymentMethod",
                    paymentMethod
            );
        }

        if (transactionId != null &&
                !transactionId.isBlank()) {

            feeRequest.put(
                    "transactionId",
                    transactionId
            );
        }

        if (remarks != null &&
                !remarks.isBlank()) {

            feeRequest.put(
                    "remarks",
                    remarks
            );
        }

        try {

            // IMPORTANT:
            // Parameter already named "headers",
            // so HTTP headers variable is named "httpHeaders".
            HttpHeaders httpHeaders =
                    new HttpHeaders();

            httpHeaders.setContentType(
                    MediaType.APPLICATION_JSON
            );

            httpHeaders.setAccept(
                    Collections.singletonList(
                            MediaType.APPLICATION_JSON
                    )
            );

            HttpEntity<Map<String, Object>> requestEntity =
                    new HttpEntity<>(
                            feeRequest,
                            httpHeaders
                    );

            ResponseEntity<String> response =
                    restTemplate.exchange(
                            FEE_SERVICE_URL
                                    + "/api/fees",
                            HttpMethod.POST,
                            requestEntity,
                            String.class
                    );

            if (!response.getStatusCode()
                    .is2xxSuccessful()) {

                throw new RuntimeException(
                        "Fee Service failed. HTTP status: "
                                + response.getStatusCode()
                );
            }

        } catch (Exception e) {

            throw new RuntimeException(
                    "Fee creation failed for Student "
                            + student.getStudentId()
                            + ": "
                            + getSafeMessage(e)
            );
        }
    }

    // ==========================================================
    // EXCEL HEADERS
    // ==========================================================

    private Map<String, Integer> buildHeaders(
            Row headerRow) {

        Map<String, Integer> headers =
                new HashMap<>();

        DataFormatter formatter =
                new DataFormatter();

        for (Cell cell : headerRow) {

            String value =
                    formatter
                            .formatCellValue(cell)
                            .trim();

            if (!value.isBlank()) {

                headers.put(
                        normalize(value),
                        cell.getColumnIndex()
                );
            }
        }

        return headers;
    }

    // ==========================================================
    // REQUIRED HEADERS
    // ==========================================================

    private void validateRequiredHeaders(
            Map<String, Integer> headers) {

        String[] required = {
                "Student ID",
                "First Name",
                "Last Name",
                "Email",
                "Team"
        };

        for (String header : required) {

            if (!headers.containsKey(
                    normalize(header))) {

                throw new RuntimeException(
                        "Missing Excel column: "
                                + header
                );
            }
        }
    }

    // ==========================================================
    // REQUIRED STRING
    // ==========================================================

    private String requiredString(
            Row row,
            Map<String, Integer> headers,
            String header) {

        String value =
                getString(
                        row,
                        headers,
                        header
                );

        if (value == null ||
                value.isBlank()) {

            throw new RuntimeException(
                    header + " is required"
            );
        }

        return value;
    }

    // ==========================================================
    // GET STRING
    // ==========================================================

    private String getString(
            Row row,
            Map<String, Integer> headers,
            String header) {

        Integer index =
                headers.get(
                        normalize(header)
                );

        if (index == null) {
            return null;
        }

        Cell cell =
                row.getCell(
                        index,
                        Row.MissingCellPolicy
                                .RETURN_BLANK_AS_NULL
                );

        if (cell == null) {
            return null;
        }

        DataFormatter formatter =
                new DataFormatter();

        String value =
                formatter
                        .formatCellValue(cell)
                        .trim();

        return value.isBlank()
                ? null
                : value;
    }

    // ==========================================================
    // GET INTEGER
    // ==========================================================

    private Integer getInteger(
            Row row,
            Map<String, Integer> headers,
            String header) {

        String value =
                getString(
                        row,
                        headers,
                        header
                );

        if (value == null) {
            return null;
        }

        try {

            return Integer.parseInt(
                    value.replace(".0", "")
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Invalid number in " + header
            );
        }
    }

    // ==========================================================
    // GET BIG DECIMAL
    // ==========================================================

    private BigDecimal getBigDecimal(
            Row row,
            Map<String, Integer> headers,
            String header) {

        String value =
                getString(
                        row,
                        headers,
                        header
                );

        if (value == null) {
            return null;
        }

        try {

            return new BigDecimal(
                    value.replace(",", "")
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Invalid amount in " + header
            );
        }
    }

    // ==========================================================
    // GET DATE
    // ==========================================================

    private LocalDate getDate(
            Row row,
            Map<String, Integer> headers,
            String header) {

        Integer index =
                headers.get(
                        normalize(header)
                );

        if (index == null) {
            return null;
        }

        Cell cell =
                row.getCell(
                        index,
                        Row.MissingCellPolicy
                                .RETURN_BLANK_AS_NULL
                );

        if (cell == null) {
            return null;
        }

        if (cell.getCellType()
                == CellType.NUMERIC
                && DateUtil.isCellDateFormatted(cell)) {

            return cell
                    .getLocalDateTimeCellValue()
                    .toLocalDate();
        }

        String value =
                new DataFormatter()
                        .formatCellValue(cell)
                        .trim();

        if (value.isBlank()) {
            return null;
        }

        List<DateTimeFormatter> formatters =
                List.of(
                        DateTimeFormatter.ISO_LOCAL_DATE,
                        DateTimeFormatter.ofPattern(
                                "dd-MM-yyyy"
                        ),
                        DateTimeFormatter.ofPattern(
                                "dd/MM/yyyy"
                        ),
                        DateTimeFormatter.ofPattern(
                                "MM-dd-yyyy"
                        ),
                        DateTimeFormatter.ofPattern(
                                "MM/dd/yyyy"
                        )
                );

        for (DateTimeFormatter formatter :
                formatters) {

            try {

                return LocalDate.parse(
                        value,
                        formatter
                );

            } catch (Exception ignored) {
            }
        }

        throw new RuntimeException(
                "Invalid date in " + header
        );
    }

    // ==========================================================
    // EMPTY ROW
    // ==========================================================

    private boolean isEmptyRow(Row row) {

        DataFormatter formatter =
                new DataFormatter();

        for (Cell cell : row) {

            if (cell != null &&
                    !formatter
                            .formatCellValue(cell)
                            .trim()
                            .isBlank()) {

                return false;
            }
        }

        return true;
    }

    // ==========================================================
    // NORMALIZE HEADER
    // ==========================================================

    private String normalize(String value) {

        return value
                .trim()
                .toLowerCase()
                .replaceAll("[^a-z0-9]", "");
    }

    // ==========================================================
    // DEFAULT VALUE
    // ==========================================================

    private String defaultValue(
            String value,
            String defaultValue) {

        return value == null ||
                value.isBlank()
                ? defaultValue
                : value;
    }

    // ==========================================================
    // STUDENT NAME
    // ==========================================================

    private String buildStudentName(
            Student student) {

        String firstName =
                student.getFirstName() != null
                        ? student.getFirstName()
                        : "";

        String lastName =
                student.getLastName() != null
                        ? student.getLastName()
                        : "";

        return (firstName + " " + lastName)
                .trim();
    }

    // ==========================================================
    // SAFE ERROR MESSAGE
    // ==========================================================

    private String getSafeMessage(Exception e) {

        String message = e.getMessage();

        if (message == null ||
                message.isBlank()) {

            return "Registration failed";
        }

        return message;
    }
}