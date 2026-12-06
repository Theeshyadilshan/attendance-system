package com.example.userservice.entity;

import java.util.LinkedHashSet;
import java.util.Set;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "modules")
public class Module {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String moduleCode;

    @Column(nullable = false)
    private String moduleName;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "module_teachers", joinColumns = @JoinColumn(name = "module_id"))
    @Column(name = "user_id", nullable = false)
    private Set<String> teacherIds = new LinkedHashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "module_students", joinColumns = @JoinColumn(name = "module_id"))
    @Column(name = "user_id", nullable = false)
    private Set<String> studentIds = new LinkedHashSet<>();

    public Module(String moduleCode, String moduleName) {
        this.moduleCode = moduleCode;
        this.moduleName = moduleName;
    }

}