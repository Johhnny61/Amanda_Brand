import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Collection } from "@shared/schema";

interface CollectionModalProps {
  collection: Collection | null;
  onClose: () => void;
  language: 'ru' | 'en';
}

export function CollectionModal({ collection, onClose, language }: CollectionModalProps) {
  if (!collection) return null;

  return (
    <Dialog open={!!collection} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid={`modal-collection-${collection.id}`}>
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            {language === 'ru' ? collection.name : collection.nameEn}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {collection.images.map((image, index) => (
              <img 
                key={index}
                src={image} 
                alt={`${collection.name} ${index + 1}`}
                className="w-full h-48 object-cover rounded-lg"
                data-testid={`image-${collection.id}-${index}`}
              />
            ))}
          </div>
          
          <div className="bg-muted p-6 rounded-xl">
            <h4 className="text-xl font-bold mb-4">
              {language === 'ru' ? 'О коллекции' : 'About Collection'}
            </h4>
            <p className="text-muted-foreground">
              {language === 'ru' ? collection.description : collection.descriptionEn}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
