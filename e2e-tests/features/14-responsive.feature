@responsive
Feature: Mobile layout
  As a staff member using a phone
  I want the application to adapt to small screens
  So that I can work from anywhere

  Background:
    Given I use a mobile device

  @TC-MOB-001
  Scenario: Login page fits a phone screen
    Given I am on the login page
    Then the page should not scroll horizontally
    When I sign in with Google as "yolanda@omniscience.co.mz"
    Then I should be on the "Painel" screen

  @TC-MOB-002
  Scenario: Module menu is available on mobile
    Given I am signed in as "secretária"
    Then the sidebar menu should contain exactly:
      | Início       |
      | Inscrições   |
      | Mensalidades |
      | Presenças    |
      | Avaliações   |
      | Turmas       |
      | Despesas     |
      | Relatórios   |
      | Definições   |
    When I click "Inscrições" in the sidebar
    Then I should be on the URL "/students"
    And the page should not scroll horizontally
