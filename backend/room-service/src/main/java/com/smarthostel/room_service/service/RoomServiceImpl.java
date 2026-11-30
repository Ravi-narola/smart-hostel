package com.smarthostel.room_service.service;

import com.smarthostel.room_service.entity.Room;
import com.smarthostel.room_service.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RoomServiceImpl implements RoomService {

    private final RoomRepository roomRepository;

    @Override
    public Room createRoom(Room room) {

        if (roomRepository.existsByRoomNumber(
                room.getRoomNumber())) {

            throw new RuntimeException(
                    "Room already exists with number: "
                            + room.getRoomNumber()
            );
        }

        validateRoom(room);

        if (room.getOccupiedBeds() == null) {
            room.setOccupiedBeds(0);
        }

        if (room.getStatus() == null ||
                room.getStatus().isBlank()) {

            room.setStatus("AVAILABLE");
        }

        validateStatus(room.getStatus());

        if (room.getOccupiedBeds() >= room.getCapacity()) {
            room.setStatus("OCCUPIED");
        }

        return roomRepository.save(room);
    }

    @Override
    public Room getRoomById(Long id) {

        return roomRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Room not found with id: " + id
                        ));
    }

    @Override
    public List<Room> getAllRooms() {
        return roomRepository.findAll();
    }

    @Override
    public Room getRoomByNumber(String roomNumber) {

        return roomRepository.findByRoomNumber(roomNumber)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Room not found with number: "
                                        + roomNumber
                        ));
    }

    @Override
    public List<Room> getRoomsByFloor(
            Integer floor) {

        return roomRepository.findByFloor(floor);
    }

    @Override
    public List<Room> getRoomsByType(
            String roomType) {

        return roomRepository.findByRoomType(roomType);
    }

    @Override
    public List<Room> getRoomsByStatus(
            String status) {

        return roomRepository.findByStatus(status);
    }

    @Override
    public List<Room> getRoomsByMinimumCapacity(
            Integer capacity) {

        return roomRepository
                .findByCapacityGreaterThanEqual(capacity);
    }

    /**
     * Assign one student to the selected room.
     *
     * Only AVAILABLE rooms can be assigned.
     */
    @Override
    public Room assignStudent(
            String roomNumber) {

        Room room =
                getRoomByNumber(roomNumber);

        if (!"AVAILABLE".equalsIgnoreCase(
                room.getStatus())) {

            throw new RuntimeException(
                    "Room " + roomNumber
                            + " is not available. Current status: "
                            + room.getStatus()
            );
        }

        if (room.getOccupiedBeds() == null) {
            room.setOccupiedBeds(0);
        }

        if (room.getOccupiedBeds()
                >= room.getCapacity()) {

            throw new RuntimeException(
                    "Room " + roomNumber
                            + " is full"
            );
        }

        room.setOccupiedBeds(
                room.getOccupiedBeds() + 1
        );

        if (room.getOccupiedBeds()
                >= room.getCapacity()) {

            room.setStatus("OCCUPIED");

        } else {

            room.setStatus("AVAILABLE");
        }

        return roomRepository.save(room);
    }

    /**
     * Release one student from the selected room.
     *
     * When a student is deleted, this method reduces
     * the occupied bed count by one.
     */
    @Override
    public Room releaseStudent(
            String roomNumber) {

        Room room =
                getRoomByNumber(roomNumber);

        if (room.getOccupiedBeds() == null ||
                room.getOccupiedBeds() <= 0) {

            throw new RuntimeException(
                    "Room " + roomNumber
                            + " has no occupied beds to release"
            );
        }

        room.setOccupiedBeds(
                room.getOccupiedBeds() - 1
        );

        /*
         * If at least one bed becomes available,
         * mark room AVAILABLE.
         *
         * We only change status from OCCUPIED.
         * Maintenance and RESERVED should remain
         * unchanged.
         */
        if (room.getOccupiedBeds()
                < room.getCapacity()
                && "OCCUPIED".equalsIgnoreCase(
                        room.getStatus())) {

            room.setStatus("AVAILABLE");
        }

        return roomRepository.save(room);
    }

    @Override
    public Room updateRoom(
            Long id,
            Room room) {

        Room existingRoom =
                getRoomById(id);

        if (!existingRoom.getRoomNumber()
                .equals(room.getRoomNumber())
                && roomRepository.existsByRoomNumber(
                        room.getRoomNumber())) {

            throw new RuntimeException(
                    "Room already exists with number: "
                            + room.getRoomNumber()
            );
        }

        validateRoom(room);

        if (room.getStatus() == null ||
                room.getStatus().isBlank()) {

            room.setStatus("AVAILABLE");
        }

        // FIXED: getStatus() instead of getStatus
        validateStatus(room.getStatus());

        if (room.getOccupiedBeds()
                >= room.getCapacity()) {

            room.setStatus("OCCUPIED");
        }

        existingRoom.setRoomNumber(
                room.getRoomNumber()
        );

        existingRoom.setFloor(
                room.getFloor()
        );

        existingRoom.setCapacity(
                room.getCapacity()
        );

        existingRoom.setOccupiedBeds(
                room.getOccupiedBeds()
        );

        existingRoom.setRoomType(
                room.getRoomType()
        );

        existingRoom.setStatus(
                room.getStatus()
        );

        existingRoom.setDescription(
                room.getDescription()
        );

        return roomRepository.save(existingRoom);
    }

    @Override
    public void deleteRoom(Long id) {

        Room room =
                getRoomById(id);

        roomRepository.delete(room);
    }

    /**
     * Validate room data.
     */
    private void validateRoom(Room room) {

        if (room.getRoomNumber() == null ||
                room.getRoomNumber().isBlank()) {

            throw new RuntimeException(
                    "Room number is required"
            );
        }

        if (room.getFloor() == null ||
                room.getFloor() < 0) {

            throw new RuntimeException(
                    "Floor cannot be negative"
            );
        }

        if (room.getCapacity() == null ||
                room.getCapacity() <= 0) {

            throw new RuntimeException(
                    "Capacity must be greater than zero"
            );
        }

        if (room.getOccupiedBeds() == null) {
            room.setOccupiedBeds(0);
        }

        if (room.getOccupiedBeds() < 0) {

            throw new RuntimeException(
                    "Occupied beds cannot be negative"
            );
        }

        if (room.getOccupiedBeds()
                > room.getCapacity()) {

            throw new RuntimeException(
                    "Occupied beds cannot exceed room capacity"
            );
        }
    }

    /**
     * Only these four room statuses are allowed.
     */
    private void validateStatus(String status) {

        if (!"AVAILABLE".equalsIgnoreCase(status)
                && !"OCCUPIED".equalsIgnoreCase(status)
                && !"MAINTENANCE".equalsIgnoreCase(status)
                && !"RESERVED".equalsIgnoreCase(status)) {

            throw new RuntimeException(
                    "Invalid room status. Allowed statuses: "
                            + "AVAILABLE, OCCUPIED, MAINTENANCE, RESERVED"
            );
        }
    }
}