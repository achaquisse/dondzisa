@search
Feature: Global student search
  As a staff member
  I want to find any student by name, code or phone from anywhere
  So that I can answer requests at the front desk without browsing lists

  Background:
    Given I am signed in as "secretária"

  @smoke @TC-SRCH-001
  Scenario Outline: Searching students by <criteria>
    When I open the global search
    And I search for "<query>"
    Then I should see <count> search results
    And I should see the search result "<student>"

    Examples:
      | criteria     | query        | count | student                 |
      | partial name | Abel         | 2     | Abel Nhantumbo          |
      | code         | STU00762     | 1     | Abel Nhantumbo          |
      | phone        | 84 705 9528  | 1     | Abdul Gafur Omar Amade  |

  @TC-SRCH-002
  Scenario: Search without matches shows an empty state
    When I open the global search
    And I search for "zzzzqqq"
    Then I should see the text "Nenhum resultado encontrado"
    And I should see 0 search results

  @TC-SRCH-003
  Scenario: Selecting a result opens the student profile
    When I open the global search
    And I search for "Abel"
    And I select the search result "Abel Nhantumbo"
    Then I should see the student profile of "Abel Nhantumbo"

  @TC-SRCH-004
  Scenario: Escape closes the search palette and cleans the URL
    When I open the global search
    Then the URL should contain "modal=search"
    When I press the key "Escape"
    Then the URL should not contain "modal=search"

  @TC-SRCH-005
  Scenario: Keyboard shortcut opens the search palette
    When I press the key "Meta+k"
    Then I should see the search box
