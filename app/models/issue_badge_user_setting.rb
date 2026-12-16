# frozen_string_literal: true

class IssueBadgeUserSetting < ActiveRecord::Base # rubocop:disable Rails/ApplicationRecord
  include Redmine::SafeAttributes
  belongs_to :user
  validates :user, presence: true
  safe_attributes 'enabled', 'show_assigned_to_group', 'query_id'

  before_save :validate_query_id

  # Rails 7.0+ takes the name as a positional argument (keyword form removed in
  # Rails 8.0); Rails 6.1 (Redmine 5) only knows the keyword form.
  if Rails::VERSION::MAJOR >= 7
    enum :badge_order, { oldest: 0, newest: 1 }
  else
    enum badge_order: { oldest: 0, newest: 1 }
  end
  scope :enabled, -> { where(enabled: true) }
  scope :show_assigned_to_group, -> { where(show_assigned_to_group: true) }

  def enabled?
    # noinspection RubyResolve
    enabled
  end

  # Issues assigned to a group the user belongs to count by default (a user who
  # never saved the preference has nil here); only an explicit "off" excludes them.
  def show_assigned_to_group?
    show_assigned_to_group.nil? || show_assigned_to_group
  end

  def validate_query_id
    query = IssueQuery.find_by(id: query_id)
    return if query.present? && query.visible?(user)

    self.query_id = nil
  end

  #
  # Class method
  #
  class << self
    def find_or_create_by_user_id(user)
      issue_badge = IssueBadgeUserSetting.find_by(user_id: user.id)
      unless issue_badge
        issue_badge = IssueBadgeUserSetting.new
        issue_badge.user = user
      end
      issue_badge
    end

    def destroy_by_user_id(user_id)
      issue_badge = IssueBadgeUserSetting.find_by(user_id: user_id)
      issue_badge&.destroy
    end
  end
end
