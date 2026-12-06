package com.example.userservice.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.example.userservice.dto.KeycloakUser;
import com.example.userservice.dto.ModuleAssignmentRequest;
import com.example.userservice.dto.ModuleRequest;
import com.example.userservice.dto.ModuleResponse;
import com.example.userservice.entity.Module;
import com.example.userservice.repository.ModuleRepository;

@ExtendWith(MockitoExtension.class)
class ModuleServiceTest {

    @Mock
    private ModuleRepository repository;

    @Mock
    private UserService userService;

    @InjectMocks
    private ModuleService moduleService;

    @Test
    void getModulesMapsEntitiesToResponseDtos() {
        Module first = new Module("CS101", "Intro to CS");
        first.setId(1L);
        first.getTeacherIds().add("t-1");
        first.getStudentIds().add("s-1");
        Module second = new Module("CS102", "Data Structures");
        second.setId(2L);
        when(repository.findAll()).thenReturn(List.of(first, second));

        List<ModuleResponse> result = moduleService.getModules();

        assertThat(result).containsExactly(
                new ModuleResponse(1L, "CS101", "Intro to CS", List.of("t-1"), List.of("s-1")),
                new ModuleResponse(2L, "CS102", "Data Structures", List.of(), List.of()));
    }

    @Test
    void createModuleTrimsInputsAndReturnsSavedDto() {
        ModuleRequest request = new ModuleRequest("  CS201  ", "  Algorithms  ");
        Module saved = new Module("CS201", "Algorithms");
        saved.setId(10L);
        when(repository.save(any(Module.class))).thenReturn(saved);

        ModuleResponse response = moduleService.createModule(request);

        ArgumentCaptor<Module> captor = ArgumentCaptor.forClass(Module.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getId()).isNull();
        assertThat(captor.getValue().getModuleCode()).isEqualTo("CS201");
        assertThat(captor.getValue().getModuleName()).isEqualTo("Algorithms");
        assertThat(response).isEqualTo(new ModuleResponse(10L, "CS201", "Algorithms", List.of(), List.of()));
    }

    @Test
    void assignUsersUpdatesProvidedSetsAndPreservesOmittedSet() {
        Module existing = new Module("CS101", "Intro to CS");
        existing.setId(1L);
        existing.getTeacherIds().add("t-old");
        existing.getStudentIds().add("s-keep");
        when(repository.findById(1L)).thenReturn(Optional.of(existing));
        when(repository.save(any(Module.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ModuleResponse response = moduleService.assignUsers(
                1L,
                new ModuleAssignmentRequest(List.of(" t-1 ", "t-2", "t-1"), null));

        assertThat(response.teacherIds()).containsExactly("t-1", "t-2");
        assertThat(response.studentIds()).containsExactly("s-keep");
    }

    @Test
    void assignUsersThrowsNotFoundWhenModuleDoesNotExist() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> moduleService.assignUsers(
                99L,
                new ModuleAssignmentRequest(List.of("t-1"), List.of("s-1"))))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void assignUsersRejectsWhenBothListsAreNull() {
        assertThatThrownBy(() -> moduleService.assignUsers(
                1L,
                new ModuleAssignmentRequest(null, null)))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void getAssignedModulesForTeacherQueriesRepositoryAndMapsDtos() {
        Module module = new Module("CS101", "Intro to CS");
        module.setId(1L);
        module.getTeacherIds().add("t-1");
        when(repository.findAssignedToTeacher("t-1")).thenReturn(List.of(module));

        List<ModuleResponse> result = moduleService.getAssignedModulesForTeacher(" t-1 ");

        assertThat(result).containsExactly(
                new ModuleResponse(1L, "CS101", "Intro to CS", List.of("t-1"), List.of()));
    }

    @Test
    void getAssignedModulesForTeacherRejectsBlankTeacherId() {
        assertThatThrownBy(() -> moduleService.getAssignedModulesForTeacher(" "))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.UNAUTHORIZED));
    }

    @Test
    void getStudentsForModuleReturnsKeycloakUsersForAssignedTeacher() {
        Module module = new Module("CS101", "Intro to CS");
        module.setId(1L);
        module.getTeacherIds().add("t-1");
        module.getStudentIds().addAll(List.of("s-1", "s-2"));
        when(repository.findById(1L)).thenReturn(Optional.of(module));

        List<KeycloakUser> students = List.of(
                new KeycloakUser("s-1", "alice", "Alice", "Smith", "alice@example.com", true, true, 1700000000000L, List.of("student")));
        when(userService.getKeycloakUsersByIds(module.getStudentIds())).thenReturn(students);

        List<KeycloakUser> result = moduleService.getStudentsForModule(1L, " t-1 ");

        assertThat(result).isEqualTo(students);
    }

    @Test
    void getStudentsForModuleForbidsUnassignedTeacher() {
        Module module = new Module("CS101", "Intro to CS");
        module.setId(1L);
        module.getTeacherIds().add("t-other");
        when(repository.findById(1L)).thenReturn(Optional.of(module));

        assertThatThrownBy(() -> moduleService.getStudentsForModule(1L, "t-1"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.FORBIDDEN));

        verifyNoInteractions(userService);
    }

    @Test
    void getStudentsForModuleThrowsNotFoundWhenModuleDoesNotExist() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> moduleService.getStudentsForModule(99L, "t-1"))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.NOT_FOUND));

        verifyNoInteractions(userService);
    }

    @Test
    void updateModuleTrimsInputsAndReturnsUpdatedDto() {
        Module existing = new Module("CS101", "Intro to CS");
        existing.setId(1L);
        existing.getTeacherIds().add("t-1");
        existing.getStudentIds().add("s-1");
        when(repository.findById(1L)).thenReturn(Optional.of(existing));
        when(repository.save(any(Module.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ModuleResponse response = moduleService.updateModule(
                1L,
                new ModuleRequest("  CS101A  ", "  Computer Science Foundations  "));

        assertThat(response).isEqualTo(new ModuleResponse(
                1L,
                "CS101A",
                "Computer Science Foundations",
                List.of("t-1"),
                List.of("s-1")));
    }

    @Test
    void updateModuleThrowsNotFoundWhenMissing() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> moduleService.updateModule(99L, new ModuleRequest("CS101", "Intro")))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void deleteModuleDeletesExistingEntity() {
        Module existing = new Module("CS101", "Intro to CS");
        existing.setId(1L);
        when(repository.findById(1L)).thenReturn(Optional.of(existing));

        moduleService.deleteModule(1L);

        verify(repository).delete(existing);
    }

    @Test
    void deleteModuleThrowsNotFoundWhenMissing() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> moduleService.deleteModule(99L))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void getEnrolledModulesForStudentQueriesRepositoryAndMapsDtos() {
        Module module = new Module("CS101", "Intro to CS");
        module.setId(1L);
        module.getStudentIds().add("s-1");
        when(repository.findEnrolledByStudent("s-1")).thenReturn(List.of(module));

        List<ModuleResponse> result = moduleService.getEnrolledModulesForStudent(" s-1 ");

        assertThat(result).containsExactly(
                new ModuleResponse(1L, "CS101", "Intro to CS", List.of(), List.of("s-1")));
    }

    @Test
    void getEnrolledModulesForStudentRejectsBlankStudentId() {
        assertThatThrownBy(() -> moduleService.getEnrolledModulesForStudent(" "))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode())
                        .isEqualTo(HttpStatus.UNAUTHORIZED));
    }
}
