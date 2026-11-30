package com.smarthostel.student_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BulkRegistrationResponse {

    private int totalRows;

    private int successCount;

    private int failedCount;

    @Builder.Default
    private List<RowResult> results = new ArrayList<>();

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class RowResult {

        private int rowNumber;

        private String studentId;

        private String studentName;

        private String status;

        private String message;

        /*
         * Student Portal Login
         */
        private String loginUsername;

        private String temporaryPassword;
    }
}