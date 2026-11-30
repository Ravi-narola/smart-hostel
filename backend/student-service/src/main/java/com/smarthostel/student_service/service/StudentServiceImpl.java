package com.smarthostel.student_service.service;

import com.smarthostel.student_service.entity.Student;
import com.smarthostel.student_service.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpMethod;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriUtils;

import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;

    private final RestTemplate restTemplate =
            AuthServiceRestTemplate.create(
                    "http://localhost:8081");

    /*
     * Microservice URLs
     */
    private static final String AUTH_SERVICE_URL =
            "http://localhost:8081";

    private static final String ATTENDANCE_SERVICE_URL =
            "http://localhost:8083";

    private static final String LEAVE_SERVICE_URL =
            "http://localhost:8084";

    private static final String NOTIFICATION_SERVICE_URL =
            "http://localhost:8085";

    private static final String ROOM_SERVICE_URL =
            "http://localhost:8086";

    private static final String FEE_SERVICE_URL =
            "http://localhost:8087";

    private static final String COMPLAINT_SERVICE_URL =
            "http://localhost:8088";

    @Override
    public Student createStudent(Student student) {

        if (studentRepository.existsByStudentId(
                student.getStudentId())) {

            throw new RuntimeException(
                    "Student ID already exists: "
                            + student.getStudentId());
        }

        if (studentRepository.existsByEmail(
                student.getEmail())) {

            throw new RuntimeException(
                    "Email already exists: "
                            + student.getEmail());
        }

        if (student.getStatus() == null ||
                student.getStatus().isBlank()) {

            student.setStatus("ACTIVE");
        }

        return studentRepository.save(student);
    }

    @Override
    public Student getStudentById(Long id) {

        return studentRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Student not found with id: "
                                        + id));
    }

    @Override
    public List<Student> getAllStudents() {

        return studentRepository.findAll();
    }

    @Override
    public Student updateStudent(
            Long id,
            Student student) {

        Student existingStudent =
                getStudentById(id);

        if (!existingStudent.getStudentId()
                .equals(student.getStudentId())
                && studentRepository.existsByStudentId(
                        student.getStudentId())) {

            throw new RuntimeException(
                    "Student ID already exists: "
                            + student.getStudentId());
        }

        if (!existingStudent.getEmail()
                .equalsIgnoreCase(student.getEmail())
                && studentRepository.existsByEmail(
                        student.getEmail())) {

            throw new RuntimeException(
                    "Email already exists: "
                            + student.getEmail());
        }

        existingStudent.setStudentId(
                student.getStudentId());

        existingStudent.setFirstName(
                student.getFirstName());

        existingStudent.setLastName(
                student.getLastName());

        existingStudent.setEmail(
                student.getEmail());

        existingStudent.setMobileNumber(
                student.getMobileNumber());

        existingStudent.setGender(
                student.getGender());

        existingStudent.setDateOfBirth(
                student.getDateOfBirth());

        existingStudent.setCourse(
                student.getCourse());

        existingStudent.setSemester(
                student.getSemester());

        existingStudent.setEnrollmentDate(
                student.getEnrollmentDate());

        existingStudent.setAddress(
                student.getAddress());

        existingStudent.setCity(
                student.getCity());

        existingStudent.setState(
                student.getState());

        existingStudent.setStatus(
                student.getStatus());

        existingStudent.setTeam(
                student.getTeam());

        existingStudent.setRoomNumber(
                student.getRoomNumber());

        return studentRepository.save(
                existingStudent);
    }

    /**
     * Delete student and all related data
     * from all microservices.
     */
    @Override
    public void deleteStudent(Long id) {

        /*
         * First get the student.
         */
        Student student =
                getStudentById(id);

        Long studentId =
                student.getId();

        String studentUsername =
                student.getStudentId();

        String roomNumber =
                student.getRoomNumber();

        /*
         * Find Auth user before deleting it.
         *
         * Notification service uses Auth user ID.
         */
        Long authUserId =
                findAuthUserId(studentUsername);

        /*
         * 1. Delete Attendance
         */
        deleteStudentRecords(
                ATTENDANCE_SERVICE_URL
                        + "/api/attendance/student/"
                        + studentId,
                "Attendance",
                studentId
        );

        /*
         * 2. Delete Leave
         */
        deleteStudentRecords(
                LEAVE_SERVICE_URL
                        + "/api/leaves/student/"
                        + studentId,
                "Leave",
                studentId
        );

        /*
         * 3. Delete Fees
         */
        deleteStudentRecords(
                FEE_SERVICE_URL
                        + "/api/fees/student/"
                        + studentId,
                "Fee",
                studentId
        );

        /*
         * 4. Delete Complaints
         */
        deleteStudentRecords(
                COMPLAINT_SERVICE_URL
                        + "/api/complaints/student/"
                        + studentId,
                "Complaint",
                studentId
        );

        /*
         * 5. Delete Notifications
         */
        if (authUserId != null) {

            deleteStudentRecords(
                    NOTIFICATION_SERVICE_URL
                            + "/api/notifications/user/"
                            + authUserId,
                    "Notification",
                    authUserId
            );
        }

        /*
         * 6. Release Room
         */
        if (roomNumber != null &&
                !roomNumber.isBlank()) {

            releaseRoom(roomNumber);
        }

        /*
         * 7. Delete Auth/Login account
         */
        if (studentUsername != null &&
                !studentUsername.isBlank()) {

            deleteAuthUser(studentUsername);
        }

        /*
         * 8. Finally delete Student record.
         */
        studentRepository.delete(student);
    }

    /**
     * Find Auth user ID using Student ID.
     *
     * If Auth account does not exist,
     * return null and continue deletion.
     */
    private Long findAuthUserId(
            String username) {

        if (username == null ||
                username.isBlank()) {

            return null;
        }

        String encodedUsername =
                UriUtils.encodePathSegment(
                        username,
                        StandardCharsets.UTF_8);

        String url =
                AUTH_SERVICE_URL
                        + "/api/auth/users/username/"
                        + encodedUsername;

        try {

            Map<String, Object> user =
                    restTemplate.getForObject(
                            url,
                            Map.class
                    );

            if (user == null ||
                    user.get("id") == null) {

                return null;
            }

            Object id =
                    user.get("id");

            if (id instanceof Number number) {
                return number.longValue();
            }

            return Long.valueOf(
                    id.toString());

        } catch (HttpClientErrorException.NotFound e) {

            /*
             * Student may not have an Auth account.
             * Continue student deletion.
             */
            return null;
        }
    }

    /**
     * Delete records returned by a student/user
     * endpoint.
     */
    private void deleteStudentRecords(
            String url,
            String serviceName,
            Long referenceId) {

        try {

            List<Map<String, Object>> records =
                    restTemplate.getForObject(
                            url,
                            List.class
                    );

            if (records == null) {
                records = Collections.emptyList();
            }

            for (Map<String, Object> record : records) {

                Object recordId =
                        record.get("id");

                if (recordId == null) {
                    continue;
                }

                String deleteUrl =
                        url.substring(
                                0,
                                url.lastIndexOf("/")
                        )
                        + "/"
                        + recordId;

                restTemplate.delete(deleteUrl);
            }

        } catch (Exception e) {

            throw new RuntimeException(
                    "Failed to delete "
                            + serviceName
                            + " data for ID "
                            + referenceId
                            + ": "
                            + getSafeMessage(e)
            );
        }
    }

    /**
     * Release student's room.
     */
    private void releaseRoom(
            String roomNumber) {

        String encodedRoomNumber =
                UriUtils.encodePathSegment(
                        roomNumber,
                        StandardCharsets.UTF_8);

        String url =
                ROOM_SERVICE_URL
                        + "/api/rooms/release/"
                        + encodedRoomNumber;

        try {

            restTemplate.postForEntity(
                    url,
                    null,
                    Map.class
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Failed to release Room "
                            + roomNumber
                            + ": "
                            + getSafeMessage(e)
            );
        }
    }

    /**
     * Delete student's Auth/Login account.
     */
    private void deleteAuthUser(
            String username) {

        String encodedUsername =
                UriUtils.encodePathSegment(
                        username,
                        StandardCharsets.UTF_8);

        String url =
                AUTH_SERVICE_URL
                        + "/api/auth/users/username/"
                        + encodedUsername;

        try {

            restTemplate.delete(url);

        } catch (HttpClientErrorException.NotFound e) {

            /*
             * Auth account already deleted.
             * Nothing to do.
             */

        } catch (Exception e) {

            throw new RuntimeException(
                    "Failed to delete Auth account for "
                            + username
                            + ": "
                            + getSafeMessage(e)
            );
        }
    }

    /**
     * Get a safe error message.
     */
    private String getSafeMessage(
            Exception e) {

        if (e.getMessage() == null ||
                e.getMessage().isBlank()) {

            return e.getClass()
                    .getSimpleName();
        }

        return e.getMessage();
    }
}