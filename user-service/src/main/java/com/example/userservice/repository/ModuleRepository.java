package com.example.userservice.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.userservice.entity.Module;

public interface ModuleRepository
        extends JpaRepository<Module, Long> {

    @Query("SELECT DISTINCT m FROM Module m JOIN m.teacherIds t WHERE t = :teacherId")
    List<Module> findAssignedToTeacher(@Param("teacherId") String teacherId);

    @Query("SELECT DISTINCT m FROM Module m JOIN m.studentIds s WHERE s = :studentId")
    List<Module> findEnrolledByStudent(@Param("studentId") String studentId);
}