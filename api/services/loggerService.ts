import { supabase } from '../client';

export class LoggerService {
    /**
     * Logs a system action to the database.
     * 
     * @param clinicId - The ID of the clinic owner (can be the user themselves if they are the owner)
     * @param userId - The ID of the user performing the action
     * @param action - The action performed (e.g., 'LOGIN', 'CREATE', 'UPDATE', 'DELETE')
     * @param resource - The resource affected (e.g., 'PATIENT', 'APPOINTMENT')
     * @param details - JSON object with details of the action (e.g., diffs, snapshots)
     * @param ipAddress - The IP address of the user
     */
    static async logAction(
        clinicId: string,
        userId: string,
        action: string,
        resource: string,
        details: any,
        ipAddress: string
    ) {
        try {
            const { error } = await supabase
                .from('system_logs')
                .insert({
                    clinic_id: clinicId,
                    user_id: userId,
                    action,
                    resource,
                    details,
                    ip_address: ipAddress
                });

            if (error) {
                console.error('[LoggerService] Error logging action:', error);
            }
        } catch (err) {
            console.error('[LoggerService] Exception logging action:', err);
        }
    }

    /**
     * Helper to calculate diff between two objects for detailed logging.
     */
    static calculateDiff(oldData: any, newData: any) {
        const diff: any = {};
        const changes: string[] = [];

        if (!oldData) return { action: 'create', data: newData, diff: newData, changes: Object.keys(newData) };
        if (!newData) return { action: 'delete', data: oldData, diff: oldData, changes: Object.keys(oldData) };

        // Compare keys
        const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);

        allKeys.forEach(key => {
            if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) {
                diff[key] = {
                    old: oldData[key],
                    new: newData[key]
                };
                changes.push(key);
            }
        });

        return {
            action: 'update',
            changes,
            diff
        };
    }
}
